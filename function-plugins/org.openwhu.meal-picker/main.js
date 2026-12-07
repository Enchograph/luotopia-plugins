"use strict";
const defaults = [
    ["beef", "番茄牛肉面", "文理学部", "16"],
    ["hotdry", "芝麻热干面", "文理学部", "7"],
    ["tofu", "香菇豆腐饭", "文理学部", "10"],
    ["fish", "酸菜鱼片饭", "工学部", "18"],
    ["chicken", "香煎鸡排饭", "工学部", "15"],
    ["noodles", "青菜鸡蛋汤面", "工学部", "9"],
    ["curry", "咖喱土豆鸡", "信息学部", "14"],
    ["dumplings", "白菜香菇水饺", "信息学部", "12"],
    ["egg", "番茄炒蛋盖饭", "信息学部", "11"],
    ["lotus", "莲藕排骨汤饭", "医学部", "17"],
    ["corn", "玉米杂粮碗", "医学部", "12"],
    ["wonton", "鲜肉小馄饨", "医学部", "10"],
];
const storeKey = "mealPrefs";
const disclaimer = "初始菜单为模拟数据。你可以添加自己的菜，或修改、删除已有餐品。";
const title = (id, text) => ({ type: "text", id, text });
const btn = (id, label, primary = false) => ({ type: "button", id, label, actionId: id, style: primary ? "primary" : "secondary" });
const label = (d) => d[1] + " · " + (d[2] || "未填地点") + " · " + (d[3] ? "¥" + d[3] : "未填价格");
async function load(ctx) {
    const raw = await ctx.host.storage.get(storeKey);
    const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const menu = Array.isArray(obj.menu) ? obj.menu.filter((d) => Array.isArray(d) && d.length === 4 && d.every(x => typeof x === "string")) : defaults.map(d => [...d]);
    function ids(v) { return Array.isArray(v) ? [...new Set(v.filter((id) => menu.some(d => d[0] === id)))] : []; }
    return { menu, picks: ids(obj.picks), recent: ids(obj.recent).slice(0, 3), rotate: obj.rotate !== false };
}
function editor(p, notice = "") {
    const nodes = [title("message", notice || "先选出你愿意吃的菜"), title("demo", disclaimer),
        btn("addDish", "＋ 添加餐品"),
        ...(p.menu.length ? [{ type: "select", id: "target", label: "选择要修改或删除的餐品", value: p.menu[0][0], options: p.menu.map(d => ({ value: d[0], label: label(d) })) }, btn("modify", "编辑所选餐品")] : []),
        btn("saveDraw", "保存预选并抽一顿", true), btn("save", "只保存名单"),
        { type: "toggle", id: "rotate", label: "优先避开最近三次抽到的菜", value: p.rotate }];
    for (const d of p.menu)
        nodes.push({ type: "toggle", id: d[0], label: label(d), value: p.picks.includes(d[0]) });
    nodes.push(btn("finish", "保存预选并抽一顿", true));
    return { state: null, view: { title: "我的餐品预选", nodes } };
}
function home(p) {
    const dish = p.menu.find(d => d[0] === p.recent[0] && p.picks.includes(d[0]));
    return { state: null, view: { title: "今天吃什么", nodes: [
                title("message", dish ? dish[1] : "预选名单已保存"),
                title("detail", dish ? label(dish).split(" · ").slice(1).join(" · ") : "从选好的菜里抽出这一顿。"),
                btn("draw", dish ? "再抽一道" : "随机抽一顿", true), btn("edit", "调整预选名单"),
                title("pool", "已选 " + p.picks.length + " 道 · " + p.menu.filter(d => p.picks.includes(d[0])).map(d => d[1]).join("、")),
                title("demo", disclaimer)
            ] } };
}
function draw(p) {
    let pool = p.picks;
    if (p.rotate) {
        for (let n = p.recent.length; n > 0; n--) {
            const fresh = p.picks.filter(id => !p.recent.slice(0, n).includes(id));
            if (fresh.length) {
                pool = fresh;
                break;
            }
        }
    }
    const id = pool[Math.floor(Math.random() * pool.length)];
    p.recent = [id, ...p.recent.filter(x => x !== id)].slice(0, 3);
}
function applyChecks(p, input) {
    p.picks = p.menu.filter(d => input[d[0]] === true).map(d => d[0]);
    p.rotate = input.rotate === true;
}
function form(p, id, values, notice = "") {
    const field = (id, label, value, maxLength) => ({ type: "input", id, label, value, maxLength });
    return { state: { id, picks: p.picks, rotate: p.rotate }, view: { title: id ? "编辑餐品" : "添加餐品", nodes: [
                title("message", notice || (id ? "修改餐品信息" : "记下你想吃的菜")),
                field("name", "菜名", values[0], 32), field("place", "食堂或地点（选填）", values[1], 32), field("price", "参考价格（元，选填）", values[2], 10),
                btn("commit", id ? "保存修改" : "添加并选入名单", true), btn("cancel", "取消"),
                ...(id ? [btn("remove", "删除这道菜")] : [])
            ] } };
}
globalThis.luotopiaPlugin = {
    apiVersion: 1,
    async render(_, ctx) { const p = await load(ctx); return p.picks.length ? home(p) : editor(p); },
    async onAction(req, ctx) {
        const p = await load(ctx), a = req.actionId;
        const persist = () => ctx.host.storage.set(storeKey, { ...p });
        if (a === "edit")
            return editor(p);
        if (a === "addDish" || a === "modify") {
            applyChecks(p, req.input);
            if (a === "addDish")
                return p.menu.length >= 80 ? editor(p, "菜单最多可保存 80 道菜。") : form(p, "", ["", "", ""]);
            const item = p.menu.find(d => d[0] === req.input.target);
            return item ? form(p, item[0], item.slice(1)) : editor(p, "请先选择要编辑的菜。");
        }
        if (["commit", "cancel", "remove", "confirmRemove", "keep"].includes(a)) {
            const state = req.state;
            if (!state || typeof state !== "object" || Array.isArray(state) || typeof state.id !== "string")
                throw Error("INVALID_INPUT");
            const id = state.id, item = p.menu.find(d => d[0] === id);
            if (id && !item)
                return editor(p, "这道菜已被移除。");
            if (Array.isArray(state.picks)) {
                const draft = state.picks;
                p.picks = p.menu.filter(d => draft.includes(d[0])).map(d => d[0]);
            }
            p.rotate = state.rotate === true;
            if (a === "cancel")
                return editor(p);
            if (a === "remove" && item)
                return { state: { ...state, confirm: true }, view: { title: "删除餐品", nodes: [title("message", "从菜单和抽选名单中移除「" + item[1] + "」？"), btn("keep", "保留餐品"), btn("confirmRemove", "确认删除", true)] } };
            if (a === "keep" && item)
                return form(p, id, item.slice(1));
            if (a === "confirmRemove" && state.confirm === true && item) {
                p.menu = p.menu.filter(d => d[0] !== id);
                p.picks = p.picks.filter(x => x !== id);
                p.recent = p.recent.filter(x => x !== id);
                await persist();
                return editor(p, "餐品已删除。");
            }
            if (a !== "commit")
                throw Error("INVALID_INPUT");
            const v = ["name", "place", "price"].map(k => String(req.input[k] ?? "").trim());
            if (!v[0])
                return form(p, id, v, "请填写菜名。");
            if (v[2] && !/^\d{1,5}(\.\d{1,2})?$/.test(v[2]))
                return form(p, id, v, "价格请填非负金额，最多两位小数，也可以留空。");
            if (item)
                item.splice(1, 3, ...v);
            else {
                if (p.menu.length >= 80)
                    return editor(p, "菜单最多可保存 80 道菜。");
                let i = 1;
                while (p.menu.some(d => d[0] === "mine" + i))
                    i++;
                const key = "mine" + i;
                p.menu.push([key, ...v]);
                p.picks.push(key);
            }
            await persist();
            return editor(p, item ? "餐品已更新。" : "已添加，并选入抽取名单。");
        }
        if (["save", "saveDraw", "finish"].includes(a)) {
            applyChecks(p, req.input);
            if (!p.picks.length && a !== "save")
                return editor(p, "至少选一道愿意吃的菜。");
        }
        else if (a !== "draw")
            throw Error("INVALID_INPUT");
        if (a !== "save") {
            if (!p.picks.length)
                return editor(p, "至少选一道愿意吃的菜。");
            draw(p);
        }
        await persist();
        return p.picks.length ? home(p) : editor(p, "已保存空名单。");
    }
};
