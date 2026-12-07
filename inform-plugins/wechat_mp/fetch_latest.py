#!/usr/bin/env python3
"""Fetch the latest 10 article links for the 22 WHU WeChat sources.

Uses JustOneAPI:
  POST /api/weixin/search-account/v1   (query: token, keyword, page)
  POST /api/weixin/get-account-history-articles/v2 (form: token, ghid, offset)

Token: JUSTONEAPI_TOKEN environment variable, or --token.

Outputs latest_links.json and latest_links.csv next to this script.
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

API_BASE = 'https://api.justoneapi.com'
SEARCH_PATH = '/api/weixin/search-account/v1'
HISTORY_PATH = '/api/weixin/get-account-history-articles/v2'
TIMEOUT = 120


def http_json(url: str, data: dict[str, str] | None = None) -> dict:
    body = None if data is None else urllib.parse.urlencode(data).encode('utf-8')
    request = urllib.request.Request(
        url,
        data=body,
        method='POST',
        headers={
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'luotopia-whu-wechat-fetch/1.0',
        },
    )
    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        payload = response.read().decode('utf-8', 'replace')
    try:
        return json.loads(payload)
    except json.JSONDecodeError as error:
        raise RuntimeError(f'响应不是 JSON: {payload[:300]}') from error


def search_account(token: str, keyword: str, page: int = 1) -> list[dict]:
    query = urllib.parse.urlencode({'token': token, 'keyword': keyword, 'page': page})
    payload = http_json(f'{API_BASE}{SEARCH_PATH}?{query}')
    if payload.get('code') != 0:
        raise RuntimeError(f"搜索失败 code={payload.get('code')} message={payload.get('message')}")
    data = payload.get('data') or {}
    return data.get('data') or []


def pick_account(candidates: list[dict], target_name: str, expected_biz: str) -> dict | None:
    def score(candidate: dict) -> int:
        name = str(candidate.get('name') or '').strip()
        biz = str(candidate.get('biz') or '').strip()
        value = 0
        if name == target_name:
            value += 100
        elif target_name and target_name in name:
            value += 40
        if expected_biz and biz == expected_biz:
            value += 200
        return value

    if not candidates:
        return None
    return max(candidates, key=score)


def parse_week_articles(value) -> int | None:
    if value is None or value == '':
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def parse_timestamp(value) -> str:
    if not isinstance(value, (int, float)) or value <= 0:
        return ''
    return datetime.fromtimestamp(value, tz=timezone.utc).astimezone().isoformat(timespec='seconds')


def fetch_articles(token: str, ghid: str, limit: int, sleep_seconds: float) -> list[dict]:
    articles: list[dict] = []
    seen_urls: set[str] = set()
    offset = ''
    for _ in range(20):
        payload = http_json(
            f'{API_BASE}{HISTORY_PATH}',
            {'token': token, 'ghid': ghid, 'offset': offset},
        )
        if payload.get('code') != 0:
            raise RuntimeError(
                f"历史列表失败 code={payload.get('code')} message={payload.get('message')}"
            )
        data = payload.get('data') or {}
        messages = ((data.get('MsgList') or {}).get('Msg') or [])
        for message in messages:
            app = message.get('AppMsg') or {}
            base = app.get('BaseInfo') or {}
            create_time = base.get('CreateTime')
            for detail in app.get('DetailInfo') or []:
                url = str(detail.get('ContentUrl') or '').strip()
                if not url or url in seen_urls:
                    continue
                seen_urls.add(url)
                send_time = detail.get('send_time') or create_time
                articles.append(
                    {
                        'title': str(detail.get('Title') or '').strip(),
                        'url': url,
                        'published_at': str(detail.get('PublishTime') or '').strip(),
                        'published_ts': int(send_time) if isinstance(send_time, (int, float)) else 0,
                        'item_index': detail.get('ItemIndex'),
                        'read': detail.get('Read'),
                        'zan': detail.get('Zan'),
                    }
                )
        paging = data.get('PagingInfo') or {}
        next_offset = str(paging.get('Offset') or '')
        if len(articles) >= limit:
            break
        if not next_offset or next_offset == offset or paging.get('IsEnd') not in (0, None):
            break
        offset = next_offset
        time.sleep(sleep_seconds)
    articles.sort(key=lambda item: item['published_ts'], reverse=True)
    return articles[:limit]


def load_sources(directory: str) -> list[dict]:
    sources = []
    for name in sorted(os.listdir(directory)):
        if not (name.startswith('org.openwhu.wechat.') and name.endswith('.json')):
            continue
        with open(os.path.join(directory, name), encoding='utf-8') as stream:
            source = json.load(stream)
        if source.get('platform') == 'wechat_mp':
            sources.append(source)
    return sources


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--token', default=os.environ.get('JUSTONEAPI_TOKEN', ''))
    parser.add_argument('--limit', type=int, default=10)
    parser.add_argument('--sleep', type=float, default=1.0)
    parser.add_argument('--only', default='', help='只跑某个 source id 或公众号名')
    parser.add_argument('--out-dir', default=os.path.dirname(os.path.abspath(__file__)))
    args = parser.parse_args()

    if not args.token:
        print('缺少 token：设置 JUSTONEAPI_TOKEN 或使用 --token', file=sys.stderr)
        return 2

    sources = load_sources(os.path.dirname(os.path.abspath(__file__)))
    if args.only:
        sources = [
            source
            for source in sources
            if source.get('id') == args.only or source.get('name') == args.only
        ]
    if not sources:
        print('没有找到匹配的 wechat_mp 源', file=sys.stderr)
        return 2

    result = {
        'generated_at': datetime.now(tz=timezone.utc).astimezone().isoformat(timespec='seconds'),
        'limit': args.limit,
        'accounts': [],
    }
    flat_rows = []

    for index, source in enumerate(sources, 1):
        name = str(source.get('name') or '')
        source_id = str(source.get('id') or '')
        expected_biz = str(source.get('externalId') or '')
        print(f'[{index}/{len(sources)}] {name}')
        try:
            candidates = search_account(args.token, name)
            candidate = pick_account(candidates, name, expected_biz)
            if candidate is None:
                raise RuntimeError('搜索无结果')
            api_biz = str(candidate.get('biz') or '')
            ghid = str(candidate.get('ghid') or '')
            if not ghid:
                raise RuntimeError('搜索结果没有 ghid')
            articles = fetch_articles(args.token, ghid, args.limit, args.sleep)
            account = {
                'id': source_id,
                'name': name,
                'input_biz': expected_biz,
                'api_biz': api_biz,
                'biz_match': bool(expected_biz) and api_biz == expected_biz,
                'api_name': str(candidate.get('name') or ''),
                'ghid': ghid,
                'fans': candidate.get('fans'),
                'week_articles': parse_week_articles(candidate.get('week_articles')),
                'latest_publish': parse_timestamp(candidate.get('lastest_publish')),
                'articles': articles,
            }
            result['accounts'].append(account)
            for article in articles:
                flat_rows.append(
                    {
                        'account': name,
                        'ghid': ghid,
                        'biz': api_biz,
                        'title': article['title'],
                        'url': article['url'],
                        'published_at': article['published_at'],
                        'read': article['read'],
                        'zan': article['zan'],
                    }
                )
            print(
                f"  biz={'OK' if account['biz_match'] else 'MISMATCH'} ghid={ghid} "
                f"week={account['week_articles']} articles={len(articles)}"
            )
        except Exception as error:  # noqa: BLE001 - keep going per account
            result['accounts'].append(
                {
                    'id': source_id,
                    'name': name,
                    'input_biz': expected_biz,
                    'error': str(error),
                    'articles': [],
                }
            )
            print(f'  ERROR {error}', file=sys.stderr)
        if index < len(sources):
            time.sleep(args.sleep)

    json_path = os.path.join(args.out_dir, 'latest_links.json')
    csv_path = os.path.join(args.out_dir, 'latest_links.csv')
    with open(json_path, 'w', encoding='utf-8', newline='\n') as stream:
        json.dump(result, stream, ensure_ascii=False, indent=2)
        stream.write('\n')
    with open(csv_path, 'w', encoding='utf-8-sig', newline='') as stream:
        writer = csv.DictWriter(
            stream,
            fieldnames=['account', 'ghid', 'biz', 'title', 'url', 'published_at', 'read', 'zan'],
        )
        writer.writeheader()
        writer.writerows(flat_rows)

    print(f'\n写入 {json_path}')
    print(f'写入 {csv_path}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
