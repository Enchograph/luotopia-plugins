# function-plugins

功能插件目录。每个子目录是一份完整插件，目录名与 `manifest.json` 的 `id` 相同。

```text
<plugin-id>/
  manifest.json   插件清单与贡献声明
  main.js         由 App 内 QuickJS 执行的脚本
  LICENSE.txt     插件许可证（不能为空）
  README.md       插件说明（可选）
  CHANGELOG.md    版本记录（可选）
```

## manifest.json 最小示例

```json
{
  "schemaVersion": 1,
  "apiVersion": 1,
  "id": "org.example.hello",
  "name": "Hello",
  "version": "1.0.0",
  "entry": "main.js",
  "description": "示例插件",
  "author": "Example",
  "license": "MIT",
  "permissions": ["storage.self"],
  "networkHosts": [],
  "views": ["main"],
  "contributions": [
    {
      "id": "card",
      "slot": "campusCard",
      "title": "Hello",
      "icon": "star",
      "viewId": "main",
      "allowedViews": ["main"],
      "size": "small",
      "color": "sky"
    }
  ],
  "config": []
}
```

- `slot` 只支持 `campusCard` 与 `settingsRow`。
- 图标只能使用宿主白名单：`timer/tune/home/list/forum/school/settings/book/calendar/star/code/cloud/chart/info`。
- 颜色只能使用：`sky/blue/green/amber/purple/pink/slate`。
- 权限只支持：`storage.self`、`network.https`、`schoolTimetable.read`。
- 详细协议见 App 仓库的 `docs/plugins/SPI-v1.md`。

## 发布流程

1. 修改插件目录，更新 `manifest.json` 的 `version`。
2. 在 `CHANGELOG.md` 增加对应版本条目。
3. `python tools/validate.py`。
4. 提交 PR。合并后 App 刷新即可看到新版本。
