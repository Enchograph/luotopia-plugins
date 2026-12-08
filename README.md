# luotopia-plugins

Luotopia 的插件与信息源仓库。所有实际内容都放在本仓库里，没有目录文件、没有指针索引：
**一个文件夹就是一份插件，一个 JSON 就是一个信息源**。

```text
function-plugins/
  org.example.study-time/
    manifest.json
    main.js
    LICENSE.txt
    README.md
    CHANGELOG.md
```

Luotopia App 通过 GitHub 的 Git Tree API 读取当前分支，按 `function-plugins/<manifest id>/`
定位插件，安装时直接下载 `manifest.json`、`main.js`、`LICENSE.txt` 三个文件。
宿主校验与本地导入完全一致；仓库本身不生成、也不维护任何 `catalog.json`。

## 官方插件元数据（official-plugins.json）

`official-plugins.json` 记录随 App 内置的官方插件元数据（原生模块与内置 JS 插件）：
`id`、名称、描述、版本、图标、颜色、类型与原生路由。运行时仍以 App 内置定义与
`function-plugins/` 中的安装包为准；该文件用于对外发布官方插件目录，补齐
`function-plugins/` 中没有对应安装包的官方插件。

## 信息源定义（inform-plugins）

`inform-plugins/` 存放社区信息源定义：按 `<platform>/` 分渠道，一个 JSON 一个源，文件名等于 `id`。服务端定时同步、
校验，并把不同平台的内容统一成 RSS 型 Feed/Item 供客户端查询。字段、平台与校验规则见
[`inform-plugins/README.md`](inform-plugins/README.md)。

## 本地资料镜像

`OpenWHU/` 是 [openwhu/OpenWHU](https://github.com/openwhu/OpenWHU) 课程资料仓库的本地工作副本
（约 4.2GB），仅供服务端学习资料镜像与元数据抽取使用，已加入 `.gitignore`，不随插件仓库分发。
服务端同步来源仍是 OpenWHU 的 `courses-latest` release。

## 约定

- 目录名必须等于 `manifest.json` 里的 `id`；`id` 必须是小写、以点或连字符分段的标识。
- `function-plugins/published.json` 是唯一的分发开关：`plugins` 里 `false` 的插件视为仓库中不存在
  （App 插件广场不展示、不提供更新）；未列出的 `id` 默认视为发布。
- 版本使用 `major.minor.patch`；App 通过比较 `manifest.json` 的 `version` 判断更新。
- `luotopia.*` 是 App 内置保留 ID，外部仓库不能使用。
- 每个插件目录只允许 `manifest.json`、`main.js`、`LICENSE.txt`、`README.md`、`CHANGELOG.md`。
- 插件代码与许可证的版权归各插件作者；本仓库只负责分发。

## 新增插件

1. 在 `function-plugins/<id>/` 放入三个必需文件。
2. 本地执行 `python tools/validate.py`。
3. 提交 PR；CI 会运行同一份校验。
4. 合并即发布。App 刷新插件广场即可看到。

旧版 `.luoplugin` 包可以用 `python tools/import_package.py <文件>` 导入成目录。

## 分支

App 默认读取 `main` 分支。fork 或镜像仓库可以在 App 里作为自定义来源使用。
