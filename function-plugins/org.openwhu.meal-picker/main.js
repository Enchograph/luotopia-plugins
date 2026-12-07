// @ts-check
/**
 * @typedef {import("../../../plugin/luotopia-plugin-sdk/index").PluginContext} Ctx
 * @typedef {import("../../../plugin/luotopia-plugin-sdk/index").PluginResult} Result
 * @typedef {import("../../../plugin/luotopia-plugin-sdk/index").ActionRequest} ActionRequest
 * @typedef {{lat:number,lng:number}} Point
 * @typedef {{id:string,name:string,area:string,kind:string,lat:number,lng:number,rating:number,price:number,tags:string[],comment:string,address:string,hours:string,signature:string}} Merchant
 * @typedef {{user:Point|null,lastId:string|null}} MealState
 */

const WHU_CENTER = {lat: 30.537, lng: 114.36};
const MAX_USER_DISTANCE_METERS = 30000;
const AREA_OPTIONS = ["文理学部", "工学部", "信息学部", "医学部", "周边"];
const KIND_OPTIONS = ["面食", "米饭", "小吃", "饮品", "烧烤", "香锅", "甜品", "其他"];
const AREA_COLORS = {
  文理学部: "amber",
  工学部: "sky",
  信息学部: "green",
  医学部: "pink",
  周边: "slate",
};

/** @type {Merchant[]} */
const MERCHANTS = [
  {id: "guiyuan-noodles", name: "桂园热干面", area: "文理学部", kind: "面食", lat: 30.5356, lng: 114.3658, rating: 4.6, price: 8, tags: ["热干面", "早餐"], comment: "食堂老牌热干面，芝麻酱香浓，早八人的救命窗口。", address: "桂园食堂一楼", hours: "06:30–13:30", signature: "热干面、蛋酒、面窝"},
  {id: "meiyuan-stirfry", name: "梅园小炒", area: "文理学部", kind: "米饭", lat: 30.5383, lng: 114.3582, rating: 4.5, price: 14, tags: ["小炒", "家常菜"], comment: "现点现炒，青椒肉丝和番茄炒蛋最稳，饭点要排队。", address: "梅园食堂二楼", hours: "11:00–13:30 / 17:00–19:00", signature: "青椒肉丝、番茄炒蛋"},
  {id: "yingyuan-pastry", name: "樱园樱花酥", area: "文理学部", kind: "小吃", lat: 30.5366, lng: 114.3632, rating: 4.7, price: 6, tags: ["樱花酥", "点心"], comment: "樱花季限定点心，酥皮清甜，适合配一杯热茶。", address: "樱园食堂旁边点", hours: "09:00–18:00", signature: "樱花酥、绿豆糕"},
  {id: "hubin-soup", name: "湖滨莲藕排骨汤", area: "文理学部", kind: "米饭", lat: 30.5424, lng: 114.3632, rating: 4.6, price: 16, tags: ["汤饭", "莲藕"], comment: "湖北胃的安慰：莲藕粉糯，排骨汤泡饭能吃两碗。", address: "湖滨食堂一楼", hours: "10:30–13:30 / 16:30–19:00", signature: "莲藕排骨汤饭"},
  {id: "fengyuan-curry", name: "枫园咖喱鸡饭", area: "文理学部", kind: "米饭", lat: 30.5419, lng: 114.3572, rating: 4.4, price: 15, tags: ["咖喱", "鸡排"], comment: "咖喱味浓但不辣，鸡排现炸，赶课时的性价比之选。", address: "枫园食堂二楼", hours: "11:00–13:00 / 17:00–19:00", signature: "咖喱鸡排饭"},
  {id: "luojia-beef-noodles", name: "珞珈山牛肉面", area: "文理学部", kind: "面食", lat: 30.5395, lng: 114.3612, rating: 4.8, price: 18, tags: ["牛肉面", "拉面"], comment: "汤头清亮，牛肉给得实在，爬山下来来一碗很舒服。", address: "珞珈山菜场旁", hours: "07:00–14:00", signature: "牛肉面、牛杂面"},
  {id: "laozhaishe-coffee", name: "老斋舍咖啡", area: "文理学部", kind: "饮品", lat: 30.5369, lng: 114.3628, rating: 4.5, price: 22, tags: ["咖啡", "自习"], comment: "图书馆边上安静的小店，美式偏酸，座位不多。", address: "老斋舍东侧", hours: "08:30–21:00", signature: "冰美式、桂花拿铁"},
  {id: "bayilu-bbq", name: "八一路烧烤铺", area: "周边", kind: "烧烤", lat: 30.5458, lng: 114.3615, rating: 4.3, price: 30, tags: ["烧烤", "夜宵"], comment: "夜宵据点，烤五花和烤茄子是招牌，记得少放辣。", address: "八一路临街", hours: "17:00–02:00", signature: "烤五花、烤茄子"},
  {id: "gongyi-hotpot", name: "工部香锅", area: "工学部", kind: "香锅", lat: 30.5312, lng: 114.3728, rating: 4.6, price: 20, tags: ["香锅", "麻辣"], comment: "自选食材按斤称，牛肉丸和藕片必点，微辣就很够劲。", address: "工学部一食堂二楼", hours: "11:00–13:30 / 17:00–19:30", signature: "麻辣香锅"},
  {id: "gonger-chicken", name: "工部鸡排饭", area: "工学部", kind: "米饭", lat: 30.532, lng: 114.3708, rating: 4.5, price: 15, tags: ["鸡排", "盖饭"], comment: "鸡排比手掌大，酱汁偏甜，配例汤能吃得很好。", address: "工学部二食堂一楼", hours: "10:30–19:30", signature: "香煎鸡排饭"},
  {id: "donghu-dumplings", name: "东湖饺子馆", area: "工学部", kind: "面食", lat: 30.533, lng: 114.3742, rating: 4.4, price: 12, tags: ["饺子", "手工"], comment: "白菜猪肉饺现包现煮，皮薄馅足，蘸醋更香。", address: "东湖南路 63 号", hours: "09:00–20:00", signature: "白菜猪肉饺、玉米鲜肉饺"},
  {id: "gongbu-malatang", name: "工部麻辣烫", area: "工学部", kind: "小吃", lat: 30.5305, lng: 114.3718, rating: 4.2, price: 18, tags: ["麻辣烫", "夜宵"], comment: "自选麻辣烫，汤底偏麻，晚上十点还在营业。", address: "工学部小西门", hours: "10:00–23:00", signature: "麻辣烫、酸辣粉"},
  {id: "donghu-tea", name: "东湖奶茶铺", area: "工学部", kind: "饮品", lat: 30.5325, lng: 114.3755, rating: 4.5, price: 14, tags: ["奶茶", "果茶"], comment: "东湖边的小窗口，桂花乌龙清爽，少糖刚好。", address: "东湖南路沿线", hours: "09:30–22:00", signature: "桂花乌龙、柠檬茶"},
  {id: "gongbu-halal", name: "工部清真拉面", area: "工学部", kind: "面食", lat: 30.5318, lng: 114.372, rating: 4.7, price: 13, tags: ["拉面", "清真"], comment: "拉面筋道，牛肉汤清而有味，冬天来一碗最合适。", address: "工学部清真食堂", hours: "07:00–13:30 / 17:00–19:00", signature: "牛肉拉面、炒面片"},
  {id: "xinyi-claypot", name: "信部煲仔饭", area: "信息学部", kind: "米饭", lat: 30.5229, lng: 114.363, rating: 4.5, price: 16, tags: ["煲仔饭", "腊味"], comment: "锅巴脆香，腊味煲仔饭配例汤，冬天很受欢迎。", address: "信息学部一食堂二楼", hours: "11:00–13:30 / 17:00–19:00", signature: "腊味煲仔饭"},
  {id: "xiner-luosifen", name: "信部螺蛳粉", area: "信息学部", kind: "其他", lat: 30.5238, lng: 114.3642, rating: 4.3, price: 15, tags: ["螺蛳粉", "米粉"], comment: "酸笋味够正，酸豆角和腐竹给得足，建议在店里吃完。", address: "信息学部二食堂", hours: "10:30–20:30", signature: "原味螺蛳粉"},
  {id: "guangbutun-braised", name: "广埠屯黄焖鸡", area: "周边", kind: "米饭", lat: 30.522, lng: 114.3605, rating: 4.4, price: 18, tags: ["黄焖鸡", "米饭"], comment: "出校门就能吃到，鸡肉入味，汤汁拌饭很扎实。", address: "广埠屯地铁站旁", hours: "10:00–21:30", signature: "黄焖鸡米饭"},
  {id: "luoyu-shengjian", name: "珞喻路生煎包", area: "周边", kind: "小吃", lat: 30.5212, lng: 114.3622, rating: 4.6, price: 10, tags: ["生煎", "早餐"], comment: "底脆汁多，刚出锅最香，早高峰排队很快。", address: "珞喻路临街", hours: "06:30–11:00", signature: "鲜肉生煎"},
  {id: "xinbu-fruit", name: "信部水果捞", area: "信息学部", kind: "甜品", lat: 30.5235, lng: 114.3625, rating: 4.7, price: 16, tags: ["水果", "酸奶"], comment: "现切水果配酸奶，分量足，夏天下午来一杯很解暑。", address: "信息学部食堂门口", hours: "10:00–21:00", signature: "招牌水果捞"},
  {id: "guangbutun-noodles", name: "广埠屯兰州拉面", area: "周边", kind: "面食", lat: 30.5216, lng: 114.3588, rating: 4.5, price: 14, tags: ["拉面", "牛肉"], comment: "清汤牛肉面，面量可以加，适合赶地铁前快速解决。", address: "广埠屯商圈", hours: "07:00–22:00", signature: "牛肉拉面"},
  {id: "medical-setmeal", name: "医学部营养套餐", area: "医学部", kind: "米饭", lat: 30.5512, lng: 114.343, rating: 4.5, price: 15, tags: ["套餐", "营养"], comment: "两荤一素搭配均衡，汤和米饭都可以续。", address: "医学部食堂二楼", hours: "10:30–13:30 / 16:30–19:00", signature: "营养套餐"},
  {id: "donghu-doupi", name: "东湖路豆皮", area: "医学部", kind: "小吃", lat: 30.5498, lng: 114.3418, rating: 4.6, price: 9, tags: ["豆皮", "早餐"], comment: "糯米豆皮外脆内糯，配蛋酒是标准武汉早餐。", address: "东湖路早餐铺", hours: "06:00–10:30", signature: "三鲜豆皮"},
  {id: "medical-halal", name: "医学部清真窗口", area: "医学部", kind: "面食", lat: 30.5518, lng: 114.3438, rating: 4.4, price: 12, tags: ["拉面", "清真"], comment: "窗口不大，牛肉面和炒面都稳定，饭点需要等位。", address: "医学部清真食堂", hours: "07:00–13:00 / 17:00–19:00", signature: "牛肉拉面"},
  {id: "donghu-fruittea", name: "东湖路鲜果茶", area: "医学部", kind: "饮品", lat: 30.5505, lng: 114.3445, rating: 4.5, price: 15, tags: ["果茶", "鲜榨"], comment: "鲜榨橙汁和葡萄柚茶都不错，少冰更适合冬天。", address: "东湖路沿线", hours: "09:00–22:00", signature: "鲜榨橙汁、葡萄柚茶"},
];

/** @param {string} id @returns {Merchant|null} */
function merchantById(id) {
  for (const m of MERCHANTS) {
    if (m.id === id) return m;
  }
  return null;
}

/** @param {unknown} value @returns {Point|null} */
function asPoint(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const point = /** @type {{lat?:unknown,lng?:unknown}} */ (value);
  if (
    typeof point.lat !== "number" ||
    typeof point.lng !== "number" ||
    !Number.isFinite(point.lat) ||
    !Number.isFinite(point.lng) ||
    point.lat < -90 ||
    point.lat > 90 ||
    point.lng < -180 ||
    point.lng > 180
  ) {
    return null;
  }
  return {lat: point.lat, lng: point.lng};
}

/** @param {Point} a @param {Point} b */
function distanceMeters(a, b) {
  const rad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const lat1 = rad(a.lat);
  const lat2 = rad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** @param {number} meters */
function formatDistance(meters) {
  return meters >= 1000
    ? (meters / 1000).toFixed(1) + " km"
    : Math.round(meters / 10) * 10 + " m";
}

/** @param {Ctx} context @returns {Promise<Point|null>} */
async function readUser(context) {
  try {
    const fix = await context.host.location.get();
    if (!fix) return null;
    const user = asPoint({lat: fix.latitude, lng: fix.longitude});
    if (!user) return null;
    if (distanceMeters(user, WHU_CENTER) > MAX_USER_DISTANCE_METERS) return null;
    return user;
  } catch (_) {
    return null;
  }
}

/** @param {unknown} value @returns {MealState} */
function readState(value) {
  const raw =
    value && typeof value === "object" && !Array.isArray(value)
      ? /** @type {{user?:unknown,lastId?:unknown}} */ (value)
      : {};
  return {
    user: asPoint(raw.user),
    lastId:
      typeof raw.lastId === "string" && merchantById(raw.lastId)
        ? raw.lastId
        : null,
  };
}

/**
 * @param {Merchant} merchant
 * @param {Point|null} user
 */
function calloutFor(merchant, user) {
  return {
    markerId: merchant.id,
    title: merchant.name,
    lines: [
      merchant.rating.toFixed(1) + " 分 · 人均 ¥" + merchant.price,
      merchant.area +
        " · " +
        merchant.kind +
        (user ? " · 距你 " + formatDistance(distanceMeters(user, merchant)) : ""),
      merchant.comment,
    ],
    style: "comic",
    accent: AREA_COLORS[merchant.area] || "amber",
  };
}

/**
 * @param {MealState} state
 * @param {{spotlight?:unknown,focus?:string,callout?:unknown}|null} options
 * @returns {Result}
 */
function homeResult(state, options) {
  /** @type {any[]} */
  const markers = MERCHANTS.map((merchant) => ({
    id: merchant.id,
    position: {lat: merchant.lat, lng: merchant.lng},
    title: merchant.name,
    color: AREA_COLORS[merchant.area] || "amber",
    actionId: "openMerchant",
  }));
  if (state.user) {
    markers.push({
      id: "current-position",
      position: {lat: state.user.lat, lng: state.user.lng},
      title: "我的位置",
      kind: "user",
    });
  }
  /** @type {any} */
  const map = {
    type: "map",
    id: "campus-map",
    center: {lat: WHU_CENTER.lat, lng: WHU_CENTER.lng},
    zoom: 13.7,
    markers,
  };
  if (options && options.spotlight) map.spotlight = options.spotlight;
  if (options && options.focus) map.focus = options.focus;
  if (options && options.callout) map.callout = options.callout;
  return {
    state,
    view: {
      title: "今天吃什么",
      layout: "fill",
      nodes: [
        map,
        {type: "text", id: "home-note", text: "商家信息为演示数据", tone: "muted"},
        {
          type: "actions",
          id: "home-actions",
          buttons: [
            {id: "draw", label: "今天吃什么", actionId: "draw", style: "primary"},
            {id: "open-list", label: "商家列表", actionId: "openList", style: "secondary"},
          ],
        },
      ],
    },
  };
}

/** @param {Ctx} context @returns {Promise<Result>} */
async function renderList(context) {
  const user = await readUser(context);
  const items = MERCHANTS.map((merchant) => {
    const distance = user ? distanceMeters(user, merchant) : null;
    return {
      id: merchant.id,
      title: merchant.name,
      subtitle: merchant.kind + " · " + merchant.address,
      meta:
        merchant.rating.toFixed(1) +
        " 分 · 人均 ¥" +
        merchant.price +
        (distance === null ? "" : " · " + formatDistance(distance)),
      tag: merchant.area,
      keywords: [merchant.area, merchant.kind, merchant.address]
        .concat(merchant.tags)
        .join(" "),
      facets: {area: merchant.area, kind: merchant.kind},
      actionId: "openMerchant",
    };
  });
  return {
    state: null,
    view: {
      title: "商家列表",
      nodes: [
        {
          type: "text",
          id: "list-note",
          text:
            "共 " +
            MERCHANTS.length +
            " 家 · 商家信息为演示数据" +
            (user ? " · 已按你的位置显示距离" : ""),
          tone: "muted",
        },
        {
          type: "catalog",
          id: "merchant-catalog",
          searchPlaceholder: "搜索餐馆、菜系或地点",
          emptyText: "没有找到匹配的商家",
          items,
          filters: [
            {
              id: "area",
              label: "区域",
              options: AREA_OPTIONS.map((value) => ({value, label: value})),
            },
            {
              id: "kind",
              label: "类型",
              options: KIND_OPTIONS.map((value) => ({value, label: value})),
            },
          ],
        },
      ],
    },
  };
}

/**
 * @param {Merchant} merchant
 * @param {Point|null} user
 * @returns {Result}
 */
function detailResult(merchant, user) {
  const distance = user ? distanceMeters(user, merchant) : null;
  /** @type {any} */
  const map = {
    type: "map",
    id: "detail-map",
    center: {lat: merchant.lat, lng: merchant.lng},
    zoom: 16.2,
    height: 220,
    focus: merchant.id,
    markers: [
      {
        id: merchant.id,
        position: {lat: merchant.lat, lng: merchant.lng},
        title: merchant.name,
        color: AREA_COLORS[merchant.area] || "amber",
      },
    ],
    callout: calloutFor(merchant, user),
  };
  /** @type {any[]} */
  const nodes = [map];
  const lines = [
    merchant.rating.toFixed(1) +
      " 分 · 人均 ¥" +
      merchant.price +
      " · " +
      merchant.area +
      (distance === null ? "" : " · 距你 " + formatDistance(distance)),
    "地址：" + merchant.address,
    "营业时间：" + merchant.hours,
    "推荐：" + merchant.signature,
    merchant.comment,
  ];
  lines.forEach((text, index) => {
    nodes.push({type: "text", id: "detail-info-" + index, text});
  });
  nodes.push({type: "text", id: "detail-note", text: "商家信息为演示数据", tone: "muted"});
  nodes.push({
    type: "actions",
    id: "detail-actions",
    buttons: [
      {id: "show-on-map", label: "在地图上查看", actionId: "showOnMap", style: "primary"},
    ],
  });
  return {state: {id: merchant.id}, view: {title: merchant.name, nodes}};
}

/** @returns {Result} */
function missingDetail() {
  return {
    state: null,
    view: {
      title: "商家详情",
      nodes: [
        {type: "text", id: "missing", text: "没有找到这家商家。", tone: "error"},
        {
          type: "actions",
          id: "missing-actions",
          buttons: [
            {id: "open-list", label: "返回商家列表", actionId: "openList", style: "primary"},
          ],
        },
      ],
    },
  };
}

/** @param {ActionRequest} request @param {Ctx} context @returns {Promise<Result>} */
async function renderDetail(request, context) {
  const raw =
    request.state && typeof request.state === "object" && !Array.isArray(request.state)
      ? /** @type {{id?:unknown}} */ (request.state)
      : {};
  const merchant = typeof raw.id === "string" ? merchantById(raw.id) : null;
  if (!merchant) return missingDetail();
  return detailResult(merchant, await readUser(context));
}

/** @type {import("../../../plugin/luotopia-plugin-sdk/index").LuotopiaPlugin} */
globalThis.luotopiaPlugin = {
  apiVersion: 2,
  /** @param {{state:unknown}} request @param {Ctx} context */
  async render(request, context) {
    if (context.viewId === "home") {
      const raw =
        request.state && typeof request.state === "object" && !Array.isArray(request.state)
          ? /** @type {{focus?:unknown}} */ (request.state)
          : {};
      const state = readState(raw);
      const focus =
        typeof raw.focus === "string" && merchantById(raw.focus) ? raw.focus : null;
      const user = await readUser(context);
      const options = focus
        ? {focus, callout: calloutFor(merchantById(focus), user)}
        : null;
      return homeResult({user, lastId: state.lastId}, options);
    }
    if (context.viewId === "list") return renderList(context);
    if (context.viewId === "detail") return renderDetail(request, context);
    throw new Error("INVALID_INPUT");
  },
  /** @param {ActionRequest} request @param {Ctx} context */
  async onAction(request, context) {
    const action = request.actionId;
    if (context.viewId === "home") {
      if (action === "draw") {
        const state = readState(request.state);
        const pool =
          MERCHANTS.length > 1 && state.lastId
            ? MERCHANTS.filter((m) => m.id !== state.lastId)
            : MERCHANTS;
        const chosen = pool[Math.floor(Math.random() * pool.length)] || MERCHANTS[0];
        return homeResult(
          {user: state.user, lastId: chosen.id},
          {
            spotlight: {
              candidates: MERCHANTS.map((m) => m.id),
              selected: chosen.id,
              durationMs: 1800,
            },
            callout: calloutFor(chosen, state.user),
          },
        );
      }
      if (action === "openList") {
        const state = readState(request.state);
        await context.host.openView("list");
        return homeResult(state, null);
      }
      if (action === "openMerchant") {
        const target =
          typeof request.target === "string" ? merchantById(request.target) : null;
        if (!target) throw new Error("INVALID_INPUT");
        const state = readState(request.state);
        await context.host.openView("detail", {id: target.id});
        return homeResult(state, null);
      }
      throw new Error("INVALID_INPUT");
    }
    if (context.viewId === "list") {
      if (action === "openMerchant") {
        const target =
          typeof request.target === "string" ? merchantById(request.target) : null;
        if (!target) throw new Error("INVALID_INPUT");
        await context.host.openView("detail", {id: target.id});
        return renderList(context);
      }
      throw new Error("INVALID_INPUT");
    }
    if (context.viewId === "detail") {
      const raw =
        request.state && typeof request.state === "object" && !Array.isArray(request.state)
          ? /** @type {{id?:unknown}} */ (request.state)
          : {};
      const merchant = typeof raw.id === "string" ? merchantById(raw.id) : null;
      if (action === "openList") {
        await context.host.openView("list");
        return missingDetail();
      }
      if (!merchant) throw new Error("INVALID_INPUT");
      if (action === "showOnMap") {
        await context.host.openView("home", {focus: merchant.id});
        return detailResult(merchant, await readUser(context));
      }
      throw new Error("INVALID_INPUT");
    }
    throw new Error("INVALID_INPUT");
  },
};
