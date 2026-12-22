// Every screen has its own address, so refresh, back and shared links work.
import { DOMAINS } from "./constants";

export const NAV = [
  { key: "dashboard", name: "Today", icon: "Sun", hotkey: "d", group: "Plan" },
  { key: "inbox", name: "Inbox", icon: "Inbox", hotkey: "i", group: "Plan" },
  { key: "tasks", name: "Tasks", icon: "ListChecks", hotkey: "t", group: "Plan" },
  { key: "calendar", name: "Calendar", icon: "CalendarDays", hotkey: "c", group: "Plan" },
  { key: "agenda", name: "Week", icon: "CalendarRange", hotkey: "a", group: "Plan" },
  { key: "projects", name: "Projects", icon: "FolderKanban", hotkey: "p", group: "Plan" },
  { key: "habits", name: "Habits", icon: "Repeat", hotkey: "h", group: "Practise" },
  { key: "focus", name: "Focus timer", icon: "Timer", hotkey: "f", group: "Practise" },
  { key: "sanctuary", name: "Sanctuary", icon: "Leaf", hotkey: "n", group: "Practise" },
  { key: "reviews", name: "Reviews", icon: "NotebookPen", hotkey: "r", group: "Look back" },
  { key: "insights", name: "Insights", icon: "TrendingUp", hotkey: "s", group: "Look back" },
  { key: "graph", name: "Connections", icon: "Network", hotkey: "g", group: "Look back" },
  { key: "all", name: "All items", icon: "Layers", hotkey: "l", group: "Look back" },
] as const;

export type ViewKey = (typeof NAV)[number]["key"] | "journal" | "settings" | (typeof DOMAINS)[number]["key"];

export interface Place {
  view: ViewKey;
  selectedProjectId: string | null;
  journalEditId: string | null;
  itemDetailId: string | null;
}

const VIEWS = new Set<string>([...NAV.map((n) => n.key), "journal", "settings", ...DOMAINS.map((d) => d.key)]);

export function toPath({ view, selectedProjectId, journalEditId, itemDetailId }: Place): string {
  const id = view === "projects" ? selectedProjectId : view === "journal" ? journalEditId : null;
  const path = view === "dashboard" ? "/app" : `/app/${view.replace("_", "-")}${id ? `/${id}` : ""}`;
  return itemDetailId ? `${path}?item=${encodeURIComponent(itemDetailId)}` : path;
}

export function fromPath(pathname: string, search = ""): Place {
  const [, , slug = "", id = ""] = pathname.split("/");
  const key = slug.replace("-", "_");
  const view = (VIEWS.has(key) ? key : "dashboard") as ViewKey;
  return {
    view,
    selectedProjectId: view === "projects" && id ? id : null,
    journalEditId: view === "journal" && id ? id : null,
    itemDetailId: new URLSearchParams(search).get("item"),
  };
}

export function viewName(view: ViewKey): string {
  if (view === "journal") return "Journal";
  if (view === "settings") return "Settings";
  return NAV.find((n) => n.key === view)?.name ?? DOMAINS.find((d) => d.key === view)?.name ?? "Life OS";
}
