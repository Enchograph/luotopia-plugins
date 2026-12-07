# inform-plugins

信息源定义目录。一个 JSON 文件对应一个信息源，文件名必须等于 `id`。服务端定时同步本目录，
校验通过后抓取或导入文章，并通过 `/api/v1/info/*` 提供 RSS 型 Feed/Item 查询。

```text
inform-plugins/
  org.openwhu.campus-news.json
  org.example.rss-feed.json
```

## 文件格式

```json
{
  "schemaVersion": 1,
  "id": "org.openwhu.campus-news",
  "version": "1.0.0",
  "name": "武大新闻网",
  "description": "武汉大学官方新闻与通知",
  "author": "openwhu",
  "license": "MIT",
  "platform": "wechat_mp",
  "externalId": "MzA3NTE...==",
  "fetchIntervalMinutes": 60,
  "tags": ["校园", "新闻"],
  "websiteUrl": "https://news.whu.edu.cn/",
  "icon": "school"
}
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `schemaVersion` | 是 | 固定为 `1` |
| `id` | 是 | 小写、点或连字符分段；文件名必须等于 id；不能使用 `luotopia.` 前缀 |
| `version` | 是 | `major.minor.patch` |
| `name` | 是 | 展示名称 |
| `description` | 否 | 简介 |
| `author` | 是 | 作者或维护者 |
| `license` | 是 | 许可证 |
| `platform` | 是 | 当前支持 `wechat_mp`、`rss`；`weibo`、`xiaohongshu` 预留 |
| `externalId` | 是 | `wechat_mp` 填公众号 `__biz`；`rss` 填 RSS/Atom 地址 |
| `strategy` | 否 | 省略时按平台默认：`wechat_mp` → `archive`，`rss` → `rss` |
| `fetchIntervalMinutes` | 否 | 默认 `60`，范围 `15` 到 `10080` |
| `tags` | 否 | 最多 10 个，每个不超过 32 字符 |
| `websiteUrl` | 否 | 信息源主页 |
| `icon` | 否 | 图标名或 URL |

## 规则

- 一个文件只能声明一个源；同一平台账号被多个文件重复声明会被拒绝。
- 文件不超过 32KB，必须是合法 JSON，不能有重复键，不能出现未知字段。
- 禁止写入任何 Cookie、Token、密码或密钥；服务端凭证统一由部署配置提供。
- 微信源当前采用服务端归档库导入，`externalId` 必须是公众号 `__biz`。
- 校验失败的文件不会上线，原因见服务端日志中的“社区源定义无效”。

## 发布

1. 在 `inform-plugins/` 新增 `<id>.json`。
2. 提交 PR，合并后服务端在下一次同步时生效。
