import { db } from "@/lib/db";
import { ok, bad } from "@/lib/api";
import { withUser } from "@/lib/route";
import { toICS, toMarkdown } from "@/lib/export-formats";

export const dynamic = "force-dynamic";

function csvEscape(v: any): string {
  if (v == null) return "";
  let s = String(v);
  // Stop spreadsheets from running a cell that starts like a formula.
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCSV(rows: (string | number)[][], headers: string[]): string {
  const lines = [headers.map(csvEscape).join(",")];
  for (const row of rows) lines.push(row.map(csvEscape).join(","));
  return lines.join("\n");
}

// GET /api/export?type=finance|reviews|items|calendar|markdown
export const GET = withUser(async (req, { userId }) => {
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") || "finance";

  if (type === "finance") {
    const items = await db.item.findMany({
      where: { userId, type: "finance" },
      orderBy: { dueDate: "asc" },
      include: { domain: true, project: { select: { name: true } } },
    });
    const rows = items.map((it) => {
      const meta = it.metadata ? safeParse(it.metadata) : {};
      return [
        it.title,
        meta.kind || "",
        meta.amount || "",
        meta.recurring || "one-time",
        it.dueDate ? new Date(it.dueDate).toISOString().slice(0, 10) : "",
        it.status,
        it.domain?.name || "",
        it.project?.name || "",
      ];
    });
    const csv = toCSV(rows, ["Title", "Kind", "Amount", "Recurrence", "Date", "Status", "Domain", "Project"]);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="lifeos-finances-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  if (type === "reviews") {
    const reviews = await db.review.findMany({ where: { userId }, orderBy: { date: "desc" } });
    const rows = reviews.map((r) => [
      r.type,
      new Date(r.date).toISOString().slice(0, 10),
      r.mood || "",
      r.energy || "",
      r.wins || "",
      r.challenges || "",
      r.learnings || "",
      r.gratitude || "",
      r.priorities ? safeParse(r.priorities).join(" | ") : "",
      r.notes || "",
    ]);
    const csv = toCSV(rows, ["Type", "Date", "Mood", "Energy", "Wins", "Challenges", "Learnings", "Gratitude", "Priorities", "Notes"]);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="lifeos-reviews-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  if (type === "items") {
    const items = await db.item.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { domain: true, project: { select: { name: true } } },
    });
    const rows = items.map((it) => [
      it.type,
      it.title,
      it.status,
      it.priority,
      it.domain?.name || "",
      it.project?.name || "",
      it.dueDate ? new Date(it.dueDate).toISOString().slice(0, 10) : "",
      it.completedAt ? new Date(it.completedAt).toISOString().slice(0, 10) : "",
      it.content || "",
    ]);
    const csv = toCSV(rows, ["Type", "Title", "Status", "Priority", "Domain", "Project", "DueDate", "CompletedDate", "Content"]);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="lifeos-items-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  if (type === "calendar" || type === "markdown") {
    const items = await db.item.findMany({
      where: { userId, status: { not: "archived" } },
      orderBy: { createdAt: "asc" },
      include: {
        domain: true,
        project: { select: { name: true } },
        tags: { include: { tag: true } },
        linksFrom: { include: { to: { select: { title: true } } } },
      },
    });
    const stamp = new Date().toISOString().slice(0, 10);
    const [body, mime, ext] = type === "calendar" ? [toICS(items), "text/calendar", "ics"] : [toMarkdown(items), "text/markdown", "md"];
    return new Response(body, {
      headers: {
        "Content-Type": `${mime}; charset=utf-8`,
        "Content-Disposition": `attachment; filename="lifeos-${type}-${stamp}.${ext}"`,
      },
    });
  }

  return bad("Unknown export type");
});

function safeParse(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}
