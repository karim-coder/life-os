"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const qk = {
  items: (params?: Record<string, string>) => ["items", params] as const,
  item: (id: string) => ["item", id] as const,
  inbox: ["inbox"] as const,
  projects: ["projects"] as const,
  project: (id: string) => ["project", id] as const,
  calendar: (params?: Record<string, string>) => ["calendar", params] as const,
  reviews: (type?: string) => ["reviews", type] as const,
  stats: ["stats"] as const,
  tags: ["tags"] as const,
  domains: ["domains"] as const,
  search: (q: string) => ["search", q] as const,
  habitLogs: (id: string) => ["habitLogs", id] as const,
  insights: ["insights"] as const,
  graph: (params?: Record<string, string>) => ["graph", params] as const,
  onThisDay: ["onThisDay"] as const,
};

async function jfetch<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      // The server works out "today" from this.
      "x-tz-offset": String(new Date().getTimezoneOffset()),
      ...(opts?.headers || {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith("/api/auth/")) window.location.href = "/login";
    throw new Error(data?.error || "Could not reach the server. Try again.");
  }
  return data as T;
}

/** One-off request with the same headers and error handling as the hooks. */
export function api(url: string, method = "GET", body?: unknown) {
  return jfetch<any>(url, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}

/** Anything that shows items, counts or dates is stale after a write. */
function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ predicate: (q) => !["session", "domains"].includes(String(q.queryKey[0])) });
}

// ── Session ──
export interface Session {
  authenticated: boolean;
  email?: string;
  name?: string | null;
  isDemo?: boolean;
  twoFactor?: boolean;
  server: { demo: boolean; registration: boolean };
}
export function useSession() {
  return useQuery({ queryKey: ["session"], queryFn: () => jfetch<Session>("/api/auth/session"), staleTime: Infinity });
}

// ── Habits ──
export interface Habit {
  id: string;
  title: string;
  domainId: string | null;
  metadata: any;
  days: string[];
  streak: number;
  best: number;
}
export function useHabits() {
  return useQuery({ queryKey: ["habits"], queryFn: () => jfetch<{ today: string; habits: Habit[] }>("/api/habits") });
}

// ── Items ──
export function useItems(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({
    queryKey: qk.items(params),
    queryFn: () => jfetch<{ items: any[] }>(`/api/items${qs ? `?${qs}` : ""}`),
  });
}

export function useItem(id: string | null) {
  return useQuery({
    queryKey: qk.item(id!),
    queryFn: () => jfetch<any>(`/api/items/${id}`),
    enabled: !!id,
  });
}

export function useCreateItem() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: any) => jfetch<any>("/api/items", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: refresh,
  });
}

export function useUpdateItem() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: any) =>
      jfetch<any>(`/api/items/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: refresh,
  });
}

export function useDeleteItem() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => jfetch<any>(`/api/items/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
}

// ── Inbox ──
export function useInbox() {
  return useQuery({ queryKey: qk.inbox, queryFn: () => jfetch<{ items: any[] }>("/api/inbox") });
}

export function useQuickCapture() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: any) => jfetch<any>("/api/inbox", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: refresh,
  });
}

// ── Projects ──
export function useProjects() {
  return useQuery({ queryKey: qk.projects, queryFn: () => jfetch<{ projects: any[] }>("/api/projects") });
}

export function useProject(id: string | null) {
  return useQuery({
    queryKey: qk.project(id!),
    queryFn: () => jfetch<any>(`/api/projects/${id}`),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: any) => jfetch<any>("/api/projects", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: refresh,
  });
}

export function useUpdateProject() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: any) =>
      jfetch<any>(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: refresh,
  });
}

export function useDeleteProject() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => jfetch<any>(`/api/projects/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
}

// ── Calendar ──
export function useCalendar(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({ queryKey: qk.calendar(params), queryFn: () => jfetch<any>(`/api/calendar?${qs}`) });
}

// ── Reviews ──
export function useReviews(type?: string) {
  const qs = type ? `?type=${type}` : "";
  return useQuery({ queryKey: qk.reviews(type), queryFn: () => jfetch<{ reviews: any[] }>(`/api/reviews${qs}`) });
}

export function useCreateReview() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: any) => jfetch<any>("/api/reviews", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: refresh,
  });
}

export function useUpdateReview() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: any) =>
      jfetch<any>(`/api/reviews/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: refresh,
  });
}

export function useDeleteReview() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => jfetch<any>(`/api/reviews/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
}

// ── Stats ──
export function useStats() {
  return useQuery({ queryKey: qk.stats, queryFn: () => jfetch<any>("/api/stats") });
}

// ── Tags ──
export function useTags() {
  return useQuery({ queryKey: qk.tags, queryFn: () => jfetch<{ tags: any[] }>("/api/tags") });
}

// ── Domains ──
export function useDomains() {
  return useQuery({ queryKey: qk.domains, queryFn: () => jfetch<{ domains: any[] }>("/api/domains") });
}

// ── Insights ──
export function useInsights() {
  return useQuery({ queryKey: qk.insights, queryFn: () => jfetch<any>("/api/insights") });
}

// ── Graph ──
export function useGraph(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return useQuery({ queryKey: qk.graph(params), queryFn: () => jfetch<any>(`/api/graph?${qs}`) });
}

// ── Export ──
export function downloadCSV(type: "finance" | "reviews" | "items") {
  const a = document.createElement("a");
  a.href = `/api/export?type=${type}`;
  a.download = "";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// ── On this day ──
export function useOnThisDay() {
  return useQuery({ queryKey: qk.onThisDay, queryFn: () => jfetch<any>("/api/on-this-day") });
}

// ── Scheduler ──
export function useRunScheduler() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: () => jfetch<any>("/api/scheduler", { method: "POST" }),
    onSuccess: refresh,
  });
}

// ── Search ──
export function useSearch(q: string) {
  return useQuery({
    queryKey: qk.search(q),
    queryFn: () => jfetch<any>(`/api/search?q=${encodeURIComponent(q)}`),
    enabled: q.length > 0,
  });
}

// ── Habit logs ──
export function useToggleHabit() {
  const qc = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; date: string; done: boolean; value?: number }) =>
      jfetch<any>(`/api/items/${id}/habit-logs`, { method: "POST", body: JSON.stringify(body) }),
    // Ticks show at once; streaks follow when the server answers.
    onMutate: async ({ id, date, done }) => {
      await Promise.all([qc.cancelQueries({ queryKey: ["habits"] }), qc.cancelQueries({ queryKey: qk.stats })]);
      qc.setQueryData<{ today: string; habits: Habit[] }>(["habits"], (old) => old && {
        ...old,
        habits: old.habits.map((h) => h.id !== id ? h : { ...h, days: done ? [...h.days, date] : h.days.filter((d) => d !== date) }),
      });
      qc.setQueryData<any>(qk.stats, (old: any) => old && {
        ...old,
        habitStats: old.habitStats.map((h: any) => h.id !== id ? h : {
          ...h,
          doneToday: date === old.today ? done : h.doneToday,
          week: h.week.map((d: any) => (d.day === date ? { ...d, done } : d)),
        }),
      });
    },
    onSettled: refresh,
  });
}

// ── Links ──
export function useCreateLink() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ fromId, ...body }: any) =>
      jfetch<any>(`/api/items/${fromId}/links`, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: refresh,
  });
}

export function useDeleteLink() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ fromId, toId, type }: { fromId: string; toId: string; type?: string }) =>
      jfetch<any>(`/api/items/${fromId}/links?toId=${toId}&type=${type || "related"}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
}
