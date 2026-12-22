// Portable exports: a calendar file any calendar app reads, and Markdown for
// note apps such as Obsidian.
import { ITEM_TYPE_MAP } from "./constants";
import { parseMeta } from "./api";

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const FREQ: Record<string, string> = {
  daily: "FREQ=DAILY",
  weekdays: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
  weekly: "FREQ=WEEKLY",
  monthly: "FREQ=MONTHLY",
  yearly: "FREQ=YEARLY",
};

/** RFC 5545 lines may be at most 75 bytes; longer ones continue after a space. */
function fold(line: string) {
  const out: string[] = [];
  let part = "";
  let size = 0;
  for (const ch of line) {
    const bytes = Buffer.byteLength(ch);
    if (size + bytes > 74) {
      out.push(part);
      part = " ";
      size = 1;
    }
    part += ch;
    size += bytes;
  }
  return [...out, part].join("\r\n");
}

export function toICS(items: any[]): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Life OS//EN", "CALSCALE:GREGORIAN"];
  for (const it of items) {
    const start: Date | null = it.scheduledAt || it.dueDate || it.startDate;
    if (!start || it.status === "done") continue;
    const rule = FREQ[parseMeta(it).metadata?.recurring];
    lines.push(
      "BEGIN:VEVENT",
      `UID:${it.id}@life-os`,
      `DTSTAMP:${icsDate(it.updatedAt)}`,
      `DTSTART:${icsDate(start)}`,
      "DURATION:PT30M",
      `SUMMARY:${icsText(it.title)}`,
      ...(it.content ? [`DESCRIPTION:${icsText(it.content)}`] : []),
      `CATEGORIES:${icsText(ITEM_TYPE_MAP[it.type]?.name || it.type)}`,
      ...(rule ? [`RRULE:${rule}`] : []),
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function toMarkdown(items: any[]): string {
  const out = ["# Life OS export", ""];
  const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  for (const type of Object.values(ITEM_TYPE_MAP)) {
    const group = items.filter((i) => i.type === type.type);
    if (!group.length) continue;
    out.push(`## ${type.name}`, "");
    for (const it of group) {
      const facts = [
        it.status !== "active" && it.status,
        it.dueDate && `due ${day(it.dueDate)}`,
        it.scheduledAt && `on ${day(it.scheduledAt)}`,
        it.domain?.name,
        it.project?.name && `project: ${it.project.name}`,
        ...it.tags.map((t: any) => `#${t.tag.name.replace(/\s+/g, "-")}`),
        ...it.linksFrom.map((l: any) => `[[${l.to.title}]]`),
      ].filter(Boolean);
      out.push(`### ${it.title}`, "");
      if (facts.length) out.push(`*${facts.join(" · ")}*`, "");
      if (it.content) out.push(it.content, "");
    }
  }
  return out.join("\n");
}
