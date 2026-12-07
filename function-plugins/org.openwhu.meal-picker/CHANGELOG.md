# Changelog

## 2.2.0

- 商家徽标改用百度 120px 实拍缩略图（168 家有图），无图时回退店名首字，不再统一使用餐叉。
- 地图 pin 与列表头像支持图片加载与缓存；加载失败自动回退。
- 新增 network.https 与 map.baidu.com 主机声明，仅用于加载商家缩略图。

## 2.1.0

- 商家数据替换为真实数据：505 家，来自百度地图与 OpenStreetMap，包含评分、价格、营业时间、电话等字段。
- 列表支持 500+ 条数据的懒加载；地图初始视野调整为覆盖文理、工部、信息、医学四区。
- 缺失评分/价格的商家如实显示“暂无评分 / 价格未收录”。

## 2.0.0

- 升级到 SPI v2：使用 map、catalog、actions 节点、fill 布局、location.read 与 openView state。
- 改为武大校园觅食地图：真实地图与定位、随机抽取动画、漫画气泡、搜索筛选列表与详情页。

## 1.1.0

- 从 Luotopia 应用内置插件包迁移到 `function-plugins/org.openwhu.meal-picker/`。
