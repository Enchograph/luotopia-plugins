"use strict";
const categories = ["餐饮", "交通", "学习", "日用", "娱乐", "其他"];
const pageSize = 8;
function localDay() {
    const d = new Date();
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
    ].join("-");
}
function money(cents) {
    return (cents / 100).toFixed(2);
}
async function entries(ctx, month) {
    return ((await ctx.host.storage.get("expenses." + month)) ?? []);
}
function button(id, label) {
    return { type: "button", id, label, actionId: id, style: "secondary" };
}
function form(rows, ctx, day, index = -1, input = {}, message = "") {
    const editing = index >= 0;
    const row = rows[index];
    const monthTotal = rows.reduce((sum, e) => sum + e.cents, 0);
    const todayTotal = rows.reduce((sum, e) => sum + (e.day === day ? e.cents : 0), 0);
    const category = String(input.category ??
        row?.category ??
        rows[rows.length - 1]?.category ??
        categories[0]);
    const nodes = [
        {
            type: "text",
            id: "summary",
            text: editing
                ? "修改 " + row.day + " 的支出"
                : "今日支出 ¥" +
                    money(todayTotal) +
                    " · 本月剩余 ¥" +
                    money(Math.round(Number(ctx.config.budget) * 100) - monthTotal),
        },
        {
            type: "input",
            id: "amount",
            label: "金额（元）",
            value: String(input.amount ?? (row ? money(row.cents) : "")),
            maxLength: 10,
        },
        {
            type: "select",
            id: "category",
            label: "分类",
            value: category,
            options: categories.map((value) => ({ value, label: value })),
        },
        {
            type: "input",
            id: "note",
            label: "备注（选填）",
            value: String(input.note ?? row?.note ?? ""),
            maxLength: 80,
        },
        {
            type: "button",
            id: "save",
            actionId: "save",
            label: editing ? "保存修改" : "记一笔",
            style: "primary",
        },
        button("history", editing ? "取消并返回明细" : "查看账目明细"),
    ];
    if (message)
        nodes.splice(1, 0, { type: "text", id: "message", text: message });
    return {
        state: { month: day.slice(0, 7), index },
        view: { title: "校园记账", nodes },
    };
}
function history(rows, month, requestedPage = 0, message = "") {
    const page = Math.min(Math.max(0, requestedPage), Math.max(0, Math.ceil(rows.length / pageSize) - 1));
    const nodes = [
        {
            type: "input",
            id: "month",
            label: "月份（YYYY-MM）",
            value: month,
            maxLength: 7,
        },
        button("lookup", "查看该月"),
        button("home", "返回记账"),
    ];
    if (message)
        nodes.push({ type: "text", id: "message", text: message });
    const totals = categories.map((category) => ({
        category,
        cents: rows.reduce((sum, r) => sum + (r.category === category ? r.cents : 0), 0),
    }));
    nodes.push({
        type: "text",
        id: "totals",
        text: rows.length
            ? totals
                .filter((t) => t.cents)
                .map((t) => t.category + " ¥" + money(t.cents))
                .join(" · ")
            : "这个月还没有支出记录。",
    });
    const end = rows.length - page * pageSize;
    for (let i = end - 1; i >= Math.max(0, end - pageSize); i--) {
        const r = rows[i];
        nodes.push(button("edit_" + i, r.day.slice(5) +
            "  " +
            r.category +
            " ¥" +
            money(r.cents) +
            (r.note ? " · " + r.note : "")));
    }
    if (page > 0)
        nodes.push(button("prev", "上一页"));
    if (end > pageSize)
        nodes.push(button("next", "下一页"));
    return { state: { month, page }, view: { title: "账目明细", nodes } };
}
globalThis.luotopiaPlugin = {
    apiVersion: 1,
    async render(_, ctx) {
        const day = localDay();
        return form(await entries(ctx, day.slice(0, 7)), ctx, day);
    },
    async onAction(req, ctx) {
        const day = localDay(), current = day.slice(0, 7);
        const state = req.state;
        const action = req.actionId;
        if (action === "home")
            return form(await entries(ctx, current), ctx, day);
        let month = state.month;
        if (action === "lookup") {
            const target = String(req.input.month).trim();
            if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(target))
                return history(await entries(ctx, month), month, 0, "请输入有效月份，例如 2026-11。");
            month = target;
        }
        const index = state.index ?? -1;
        if (action === "save" && index < 0)
            month = current;
        const rows = await entries(ctx, month);
        if (action === "save") {
            const amount = String(req.input.amount ?? "").trim();
            const cents = Math.round(Number(amount) * 100);
            const category = String(req.input.category);
            const date = index < 0 ? day : rows[index].day;
            if (!/^\d{1,7}(\.\d{1,2})?$/.test(amount) || cents < 1)
                return form(rows, ctx, date, index, req.input, "请输入大于零的金额，最多保留两位小数。");
            if (!categories.includes(category))
                throw Error("INVALID_INPUT");
            const expense = {
                day: date,
                cents,
                category,
                note: String(req.input.note ?? "").trim(),
            };
            if (index < 0)
                rows.push(expense);
            else
                rows[index] = expense;
            await ctx.host.storage.set("expenses." + month, rows);
            return index < 0
                ? form(rows, ctx, day, -1, {}, "已记入 " + category + " ¥" + money(cents))
                : history(rows, month, 0, "已保存修改。");
        }
        if (/^edit_\d+$/.test(action)) {
            const i = Number(action.slice(5));
            return form(rows, ctx, rows[i].day, i);
        }
        if (action === "prev" || action === "next")
            return history(rows, month, (state.page ?? 0) + (action === "next" ? 1 : -1));
        if (action === "lookup" || action === "history")
            return history(rows, month);
        throw Error("INVALID_INPUT");
    },
};
