# WeChat 信息源（22 个）

按 2026-12-08 定稿的 22 个账号生成。目录名必须是 `wechat_mp`，与服务端 platform 一致；`wechat/` 不会被扫描。

替换说明：
- “武大发布”未找到独立认证号，按要求替换为“武汉大学图书馆”。
- “融媒体中心学生记者团”未找到独立运营的公众号（其内容主要发布在“武汉大学”官微），替换为“康腾实践中心”。

| 公众号 | __biz | 状态 |
| --- | --- | --- |
| 武汉大学 | `MzA5MjM3MzUxMA==` | 待核验 |
| 武汉大学图书馆 | `MzAwOTIyNTQ4MQ==` | 已核验 |
| 武汉大学本科生院 | `Mzk0MzM4Nzc0OA==` | 待核验 |
| 武汉大学研究生院 | `Mzk5MDg5Mjc3NQ==` | 待核验 |
| 武汉大学学生工作部 | `MzI0MjEwNDgwMA==` | 待核验 |
| 武汉大学学生会 | `MzA3MTc1NTIyNA==` | 待核验 |
| 武汉大学研究生会 | `Mzg4MTA1MjkxMQ==` | 待核验 |
| 武汉大学全心权益 | `MjM5OTA0MDgwMA==` | 待核验 |
| 青春珞珈 | `MzAxNDEyNTc0Ng==` | 已核验 |
| 武汉大学社团中心 | `MzIyNzAxNzk1OQ==` | 已核验 |
| GeoScience Café | `MzAwNzA1NjM1Nw==` | 已核验 |
| 武大选调 | `MzI1MTc0NTA2MQ==` | 待核验 |
| 康腾实践中心 | `MjM5NDM2OTEyOQ==` | 已核验 |
| 春英诗社 | `MzA5Mjk3NTUzNQ==` | 已核验 |
| 阅微书社 | `MzA4ODA2NjQ2Nw==` | 待核验 |
| 踪点戏剧社 | `MjM5MDY3Nzk5NA==` | 已核验 |
| 武大笛箫 | `MjM5OTQ5NzA1OQ==` | 待核验 |
| 珞珈观茶 | `Mzk0MDIyMjkyOA==` | 待核验 |
| 武大天协 | `MzU4NDgzOTExNA==` | 待核验 |
| 武大龙舟 | `MzA3MTg0NTE5Nw==` | 已核验 |
| 武汉大学自行车协会 | `MjM5ODEzOTQ4MA==` | 待核验 |
| WHU跋涉者 | `MzA3Njk2NzMzMg==` | 已核验 |

“待核验”表示 `__biz` 是从公开文章 URL 反查的候选值，需要在微信客户端或 MPider/商业 API 中按账号名确认；确认后直接改对应 JSON 的 `externalId`。

## 取最近 10 篇链接

```bash
export JUSTONEAPI_TOKEN=<token>
python inform-plugins/wechat_mp/fetch_latest.py
```

- 默认读取同目录 22 个 `org.openwhu.wechat.*.json`。
- 每个号按名称搜索账号 → 拿 `ghid` → 调历史文章 V2 → 取最近 10 篇。
- 输出 `latest_links.json` 和 `latest_links.csv`。
- 只跑一个号：`--only 武大选调`。
- `biz_match=false` 表示搜索结果的 `biz` 与 JSON 的 `externalId` 不一致，需要核验后修正 JSON。
