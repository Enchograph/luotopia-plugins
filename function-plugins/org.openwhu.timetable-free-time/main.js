"use strict";
function dayText(date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");
}
function clock(minutes) {
    return (String(Math.floor(minutes / 60)).padStart(2, "0") +
        ":" +
        String(minutes % 60).padStart(2, "0"));
}
function page(day, minutes, tables = [], selected = "", message = "", lines = []) {
    const nodes = [
        {
            type: "input",
            id: "day",
            label: "日期（YYYY-MM-DD）",
            value: day,
            maxLength: 10,
        },
        {
            type: "number",
            id: "minutes",
            label: "至少需要多少分钟",
            value: minutes,
            min: 1,
            max: 1440,
        },
    ];
    if (tables.length > 1)
        nodes.push({
            type: "select",
            id: "table",
            label: "教务课表",
            value: selected,
            options: tables.map((t) => ({ value: t.id, label: t.name })),
        });
    nodes.push({
        type: "button",
        id: "query",
        label: "查询空档",
        actionId: "query",
        style: "primary",
    });
    if (message)
        nodes.push({ type: "text", id: "message", text: message });
    for (let i = 0; i < lines.length; i += 64)
        nodes.push({
            type: "text",
            id: "gaps_" + i,
            text: lines.slice(i, i + 64).join("\n"),
        });
    return { state: { selected }, view: { title: "课表空档", nodes } };
}
function freeIntervals(busy, minimum) {
    busy.sort((a, b) => a[0] - b[0]);
    const gaps = [];
    let cursor = 0;
    for (const [start, end] of busy) {
        if (start - cursor >= minimum)
            gaps.push([cursor, start]);
        cursor = Math.max(cursor, end);
    }
    if (1440 - cursor >= minimum)
        gaps.push([cursor, 1440]);
    return gaps;
}
globalThis.luotopiaPlugin = {
    apiVersion: 1,
    render() {
        return page(dayText(new Date()), 60, [], "", "按当天 00:00 至 24:00 查询已导入的教务课表。");
    },
    async onAction(req, ctx) {
        if (req.actionId !== "query")
            throw Error("INVALID_INPUT");
        const day = String(req.input.day ?? "").trim();
        const minutes = Number(req.input.minutes);
        const start = new Date(day + "T00:00:00");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) ||
            dayText(start) !== day ||
            !Number.isInteger(minutes) ||
            minutes < 1 ||
            minutes > 1440)
            return page(day, Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440
                ? minutes
                : 60, [], "", "请填写有效日期和 1 至 1440 的整数分钟数。");
        const tomorrow = new Date(start);
        tomorrow.setDate(start.getDate() + 1);
        const nextDay = tomorrow.getTime();
        let tables = [];
        let selected = "";
        try {
            tables = (await ctx.host.schoolTimetable.listTimetables()).map((t) => ({
                id: t.id,
                name: (t.name || t.id).slice(0, 128),
            }));
            if (!tables.length)
                return page(day, minutes, [], "", "当前会话没有已导入的教务课表。请先到课程表页面导入，再查询。");
            const requested = String(req.input.table ??
                req.state?.selected ??
                "");
            selected = tables.some((t) => t.id === requested)
                ? requested
                : tables[0].id;
            if (tables.length > 1 && selected !== requested)
                return page(day, minutes, tables, selected, "请选择要查询的课表。");
            const busy = [];
            let offset = 0, total = 0, incomplete = false;
            do {
                const batch = await ctx.host.schoolTimetable.getCourses({
                    timetableId: selected,
                    offset,
                    limit: 100,
                });
                total = batch.total;
                for (const course of batch.items) {
                    const a = Date.parse(course.startAt ?? ""), b = Date.parse(course.endAt ?? "");
                    if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) {
                        if (!(Number.isFinite(a) && a >= nextDay) &&
                            !(Number.isFinite(b) && b <= start.getTime()))
                            incomplete = true;
                        continue;
                    }
                    if (a >= nextDay || b <= start.getTime())
                        continue;
                    busy.push([
                        Math.max(0, Math.floor((a - start.getTime()) / 60000)),
                        Math.min(1440, Math.ceil((b - start.getTime()) / 60000)),
                    ]);
                }
                offset += batch.items.length;
                if (batch.items.length === 0 && offset < total)
                    throw Error("INCOMPLETE");
            } while (offset < total);
            if (incomplete)
                return page(day, minutes, tables, selected, "课表中有课程缺少有效起止时间，无法确认当天的完整空档。请检查课表后重试。");
            const gaps = freeIntervals(busy, minutes);
            const name = tables.find((t) => t.id === selected).name;
            const lines = gaps.map(([a, b]) => clock(a) + "–" + clock(b) + "（" + (b - a) + " 分钟）");
            return page(day, minutes, tables, selected, name +
                " · " +
                day +
                "\n" +
                (gaps.length
                    ? "符合条件的空档：" + gaps.length + " 段"
                    : "当天没有满足时长的连续空档。"), lines);
        }
        catch (error) {
            const auth = error instanceof Error && error.message.includes("AUTH_REQUIRED");
            return page(day, minutes, tables, selected, auth
                ? "请先登录武大教务账户并导入课表，再查询空档。"
                : "课表读取未完成，请检查登录和课表导入状态后重试。");
        }
    },
};
