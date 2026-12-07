"use strict";
const key = "pomodoroV1";
const labels = { focus: "专注", shortBreak: "短休息", longBreak: "长休息" };
const duration = (ctx, p) => Math.max(1, Math.min(180, Math.round(Number(ctx.config[p]) || { focus: 25, shortBreak: 5, longBreak: 15 }[p])));
const button = (id, label, primary = false) => ({ type: "button", id, label, actionId: id, style: primary ? "primary" : "secondary" });
const txt = (id, text) => ({ type: "text", id, text });
const dateKey = (ms) => { const d = new Date(ms); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); };
function time(ms) { const sec = Math.ceil(Math.max(0, ms) / 1000); return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0"); }
async function read(ctx) {
    const value = await ctx.host.storage.get(key);
    if (value && typeof value === "object" && !Array.isArray(value) && typeof value.count === "number" && value.days)
        return value;
    return { session: null, next: "focus", count: 0, days: {} };
}
function finish(s, now) {
    const t = s.session;
    if (!t || !t.end || t.end > now)
        return false;
    if (t.phase === "focus") {
        const day = dateKey(t.end), stats = s.days[day] ?? { rounds: 0, minutes: 0 };
        stats.rounds++;
        stats.minutes += t.minutes;
        s.days[day] = stats;
        s.count++;
        s.next = s.count % 4 === 0 ? "longBreak" : "shortBreak";
    }
    else {
        s.next = "focus";
    }
    s.session = null;
    return true;
}
function page(s, ctx, now) {
    const t = s.session, phase = t?.phase ?? s.next, ms = t ? (t.end ? Math.max(0, t.end - now) : t.remaining) : duration(ctx, phase) * 60000;
    const today = s.days[dateKey(now)] ?? { minutes: 0, rounds: 0 };
    const nodes = [txt("phase", labels[phase] + (t ? (t.end ? "中" : "已暂停") : "准备好了")),
        txt(t?.end ? "deadline_" + t.end : "clock", time(ms))];
    if (!t) {
        nodes.push(button("start", "开始" + labels[phase], true));
        if (phase !== "focus")
            nodes.push(button("skip", "跳过休息"));
    }
    else {
        nodes.push(button(t.end ? "pause" : "resume", t.end ? "暂停" : "继续" + labels[phase], true), button("reset", "放弃本轮"));
        if (t.end)
            nodes.push(button("sync", "查看最新进度"));
    }
    nodes.push(txt("stats", "今日完成 " + today.rounds + " 轮 · 专注 " + today.minutes + " 分钟 / 目标 " + (ctx.config.targetMinutes ?? 120) + " 分钟"));
    const days = Object.keys(s.days).sort().reverse().slice(0, 7);
    if (days.length)
        nodes.push({ type: "list", id: "history", items: days.map((d, i) => ({ id: "d" + i, title: d, subtitle: s.days[d].rounds + " 轮 · " + s.days[d].minutes + " 分钟" })) });
    return { state: null, view: { title: "番茄钟", nodes } };
}
globalThis.luotopiaPlugin = { apiVersion: 1,
    async render(_, ctx) {
        if (ctx.viewId === "preferences")
            return { state: null, view: { title: "番茄钟设置", nodes: [txt("settings", "专注 " + duration(ctx, "focus") + " 分钟 · 短休息 " + duration(ctx, "shortBreak") + " 分钟 · 长休息 " + duration(ctx, "longBreak") + " 分钟"), txt("hint", "可在插件参数中调整时长和每日目标。新设置从下一轮生效。")] } };
        const now = Date.now(), s = await read(ctx);
        finish(s, now);
        return page(s, ctx, now);
    },
    async onAction(req, ctx) {
        const now = Date.now(), s = await read(ctx);
        const expired = finish(s, now), t = s.session;
        switch (req.actionId) {
            case "start":
                if (!t) {
                    const minutes = duration(ctx, s.next);
                    s.session = { phase: s.next, minutes, end: now + minutes * 60000, remaining: 0 };
                }
                break;
            case "pause":
                if (t && t.end) {
                    t.remaining = t.end - now;
                    t.end = 0;
                }
                break;
            case "resume":
                if (t && !t.end) {
                    t.end = now + t.remaining;
                    t.remaining = 0;
                }
                break;
            case "reset":
                if (!expired && t) {
                    s.session = null;
                    s.next = "focus";
                }
                break;
            case "skip":
                if (!t)
                    s.next = "focus";
                break;
            case "sync": break;
            default: throw Error("INVALID_INPUT");
        }
        await ctx.host.storage.set(key, s);
        return page(s, ctx, now);
    }
};
