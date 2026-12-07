# Changelog

## 2.1.0

- 商家数据替换为真实数据：505 家，来自百度地图与 OpenStreetMap，包含评分、价格、营业时间、电话等字段。
- 列表支持 500+ 条数据的懒加载；地图初始视野调整为覆盖文理、工部、信息、医学四区。
- 缺失评分/价格的商家如实显示“暂无评分 / 价格未收录”。

## 2.0.0

- 升级到 SPI v2：使用 map、catalog、actions 节点、fill 布局、location.read 与 openView state。
- 改为武大校园觅食地图：真实地图与定位、随机抽取动画、漫画气泡、搜索筛选列表与详情页。
- 商家名称、评分、价格、位置等为演示数据。

## 1.1.0

- 从 Luotopia 应用内置插件包迁移到 `function-plugins/org.openwhu.meal-picker/`。
