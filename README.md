# luotopia-plugins

Luotopia 的插件仓库。所有实际插件内容都放在本仓库里，没有目录文件、没有指针索引：
**一个文件夹就是一份插件**。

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

## 约定

- 目录名必须等于 `manifest.json` 里的 `id`；`id` 必须是小写、以点或连字符分段的标识。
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
