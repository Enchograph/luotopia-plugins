"use strict";
function dateText(d) {
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
    ].join("-");
}
function validDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s))
        return false;
    const [y, m, d] = s.split("-").map(Number);
    return dateText(new Date(y, m - 1, d)) === s;
}
function button(id, label, primary = false) {
    return {
        type: "button",
        id,
        actionId: id,
        label,
        style: primary ? "primary" : "secondary",
    };
}
function input(id, label, value, maxLength) {
    return { type: "input", id, label, value, maxLength };
}
function readDraft(fields) {
    return {
        title: String(fields.title ?? "").trim(),
        course: String(fields.course ?? "").trim(),
        due: String(fields.due ?? "").trim(),
    };
}
function editor(draft, message = "") {
    const nodes = [
        input("title", "作业名称", draft.title, 64),
        input("course", "课程名称", draft.course, 64),
        button("pick", "从教务课表选课"),
        input("due", "截止日期（YYYY-MM-DD）", draft.due, 10),
    ];
    if (message)
        nodes.push({ type: "text", id: "notice", text: message });
    nodes.push(button("save", "保存作业", true), button("home", "返回清单"));
    return { state: { draft }, view: { title: "新增作业", nodes } };
}
async function tasks(ctx) {
    return ((await ctx.host.storage.get("tasks")) ?? []);
}
function dashboard(rows, requested = 0) {
    const now = new Date(), today = dateText(now);
    now.setDate(now.getDate() + ((7 - now.getDay()) % 7));
    const sunday = dateText(now);
    const group = (t) => t.done ? 3 : t.due < today ? 0 : t.due <= sunday ? 1 : 2;
    const labels = ["已逾期", "本周要交", "以后要交", "已完成"];
    const sorted = [...rows].sort((a, b) => group(a) - group(b) || a.due.localeCompare(b.due) || a.id - b.id);
    const page = Math.max(0, Math.min(requested, Math.ceil(rows.length / 8) - 1));
    const nodes = [button("new", "新增作业", true)];
    if (!rows.length)
        nodes.push({
            type: "text",
            id: "empty",
            text: "还没有作业，先记下第一项吧。",
        });
    let previous = -1;
    for (const t of sorted.slice(page * 8, page * 8 + 8)) {
        const g = group(t);
        if (g !== previous)
            nodes.push({ type: "text", id: "group_" + g, text: labels[g] });
        previous = g;
        nodes.push({
            type: "text",
            id: "task_" + t.id,
            text: t.title + "\n" + t.course + " · " + t.due,
        }, button((t.done ? "undo_" : "done_") + t.id, t.done ? "恢复为待交" : "标记完成"));
    }
    if (page > 0)
        nodes.push(button("prev", "上一页"));
    if ((page + 1) * 8 < rows.length)
        nodes.push(button("next", "下一页"));
    return { state: { page }, view: { title: "作业清单", nodes } };
}
globalThis.luotopiaPlugin = {
    apiVersion: 1,
    async render(_, ctx) {
        return dashboard(await tasks(ctx));
    },
    async onAction(req, ctx) {
        const action = req.actionId;
        const fields = req.input;
        if (action === "new")
            return editor({ course: "", title: "", due: dateText(new Date()) });
        const form = req.state;
        if (action === "cancel_pick")
            return editor(form.draft);
        if (action === "choose")
            return editor({ ...form.draft, course: String(fields.selected) });
        if (action === "pick" || action === "load") {
            const draft = action === "pick" ? readDraft(fields) : form.draft;
            try {
                if (action === "pick") {
                    const tables = await ctx.host.schoolTimetable.listTimetables();
                    if (!tables.length)
                        return editor(draft, "当前会话没有已导入的课表，可手填课程名称。");
                    return {
                        state: { draft },
                        view: {
                            title: "选择课表",
                            nodes: [
                                {
                                    type: "select",
                                    id: "table",
                                    label: "教务课表",
                                    value: tables[0].id,
                                    options: tables.map((t) => ({
                                        value: t.id,
                                        label: (t.name || t.id).slice(0, 128),
                                    })),
                                },
                                button("load", "查看课程", true),
                                button("cancel_pick", "返回填写"),
                            ],
                        },
                    };
                }
                const names = new Set();
                let offset = 0, total = 0;
                do {
                    const batch = await ctx.host.schoolTimetable.getCourses({
                        timetableId: String(fields.table),
                        offset,
                        limit: 100,
                    });
                    for (const c of batch.items) {
                        const title = c.title.trim();
                        if (title && title.length <= 64)
                            names.add(title);
                    }
                    offset += batch.items.length;
                    total = batch.total;
                    if (!batch.items.length)
                        break;
                } while (offset < total && names.size < 100);
                const courses = [...names].slice(0, 100);
                if (!courses.length)
                    return editor(draft, "课表中没有可选课程，可手填课程名称。");
                return {
                    state: { draft },
                    view: {
                        title: "选择课程",
                        nodes: [
                            {
                                type: "select",
                                id: "selected",
                                label: "课程",
                                value: courses[0],
                                options: courses.map((value) => ({ value, label: value })),
                            },
                            button("choose", "使用这门课", true),
                            button("cancel_pick", "返回填写"),
                        ],
                    },
                };
            }
            catch {
                return editor(draft, "请确认已登录教务账户并导入课表，也可以手填课程名称。");
            }
        }
        const rows = await tasks(ctx);
        const page = req.state?.page ?? 0;
        if (action === "save") {
            const d = readDraft(fields);
            if (!d.title || !d.course || !validDate(d.due))
                return editor(d, "请填写作业、课程和有效的截止日期。");
            rows.push({
                ...d,
                id: (rows[rows.length - 1]?.id ?? 0) + 1,
                done: false,
            });
            await ctx.host.storage.set("tasks", rows);
            return dashboard(rows);
        }
        const match = /^(done|undo)_(\d+)$/.exec(action);
        if (match) {
            const task = rows.find((t) => t.id === Number(match[2]));
            if (task) {
                task.done = match[1] === "done";
                await ctx.host.storage.set("tasks", rows);
            }
            return dashboard(rows, page);
        }
        if (action === "next" || action === "prev")
            return dashboard(rows, page + (action === "next" ? 1 : -1));
        if (action === "home")
            return dashboard(rows);
        throw Error("INVALID_INPUT");
    },
};
