# 小红书信息源（10 个）

按 2026-12-08 粉丝数前 10 的武大学生社团/组织账号生成。

**本目录只作一次性抓取留档，不参与服务端社区同步。** 服务端不自动请求小红书，也不保存 JustOneAPI Token；`manual/` 和 `snapshots/` 都不会被 `inform-plugins/<platform>/<id>.json` 扫描规则读取。

目录结构：

- `manual/`：10 个账号的源定义，保留 `externalId` 等信息，供未来手动导入工具使用。
- `snapshots/`：最近 20 篇的抓取结果。

| 账号 | 小红书号 | 粉丝 | 用户 ID | 源 ID |
| --- | --- | ---: | --- | --- |
| 武汉大学研究生会WHUGU | `360436513` | 2241 | `5d3c4e1b000000001002ae97` | `org.openwhu.xiaohongshu.whu-graduate-union` |
| 武汉大学海燕合唱团 | `9789469070` | 1282 | `64c505d5000000000b00877c` | `org.openwhu.xiaohongshu.whu-haiyan-choir` |
| 武汉大学长跑协会 | `WHU_Runner` | 1101 | `645f3c530000000029012132` | `org.openwhu.xiaohongshu.whu-long-run-club` |
| 武汉大学青年摄影协会 | `49651601457` | 698 | `6854d685000000001d015251` | `org.openwhu.xiaohongshu.whu-youth-photography` |
| 武汉大学动漫协会 | `WHUDAYS1997` | 629 | `65ddd78e000000000b030ad5` | `org.openwhu.xiaohongshu.whu-anime-club` |
| 武汉大学音乐剧社 | `26553433979` | 624 | `667abaa30000000007005fc9` | `org.openwhu.xiaohongshu.whu-musical-club` |
| 武汉大学春晖公益中心（学生） | `26050584667` | 598 | `66a1f161000000000b03177c` | `org.openwhu.xiaohongshu.whu-chunhui-public-welfare` |
| 踪点戏剧社 | `4310425681` | 487 | `64c92efc000000000e026820` | `org.openwhu.xiaohongshu.zongdian-drama-club` |
| 武大shining | `4925260946` | 416 | `616199d40000000002027876` | `org.openwhu.xiaohongshu.whu-shining-dance` |
| 武汉大学原创音乐协会 | `63888825039` | 309 | `680a2c4a000000000e02cfed` | `org.openwhu.xiaohongshu.whu-original-music` |

说明：

- `externalId` 使用小红书内部用户 ID；也支持 `https://www.xiaohongshu.com/user/profile/<id>` 形式，未来手动导入工具可按需归一化。
- 10 个账号均已抓取最近 20 篇（青年摄影协会历史笔记不足 20 篇，抓取其全部 17 篇）。
- 列表接口只返回标题、封面、互动数和部分正文；没有正文时只展示标题与图片，不重复标题。
- 不在 JSON 中写入任何 Token；服务端当前不读取本目录，也不需要 JustOneAPI 凭证。

## 抓取快照

- `snapshots/2026-12-08-top10-latest20.json`：10 个账号最近 20 篇的抓取结果（青年摄影协会历史笔记只有 17 篇），含标题、正文、发布时间、互动数和图片地址。
- `snapshots/` 子目录不会被服务端社区同步扫描，仅作留档。
