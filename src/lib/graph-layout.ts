export interface GraphNode { id: string; kind: "item" | "project"; type: string; title: string; color: string; status?: string; domain?: string | null }
export interface GraphEdge { id: string; source: string; target: string; kind: "link" | "project" }

/**
 * Places nodes so linked ones sit together. It settles in one go, so the map
 * is still when it appears, and the same data always gives the same picture.
 */
export function layoutGraph(nodes: GraphNode[], edges: GraphEdge[]) {
  const spread = 44 * Math.sqrt(nodes.length + 1);
  const at = nodes.map((n, i) => {
    const angle = i * 2.399963; // golden angle: an even spiral to start from
    const r = spread * Math.sqrt((i + 0.5) / nodes.length);
    return { x: Math.cos(angle) * r, y: Math.sin(angle) * r, vx: 0, vy: 0, size: n.kind === "project" ? 15 : 8 };
  });
  const index = new Map(nodes.map((n, i) => [n.id, i]));
  const pairs = edges.flatMap((e) => {
    const a = index.get(e.source);
    const b = index.get(e.target);
    return a === undefined || b === undefined ? [] : [[at[a], at[b]] as const];
  });

  for (let tick = 0, heat = 1; tick < 260; tick++, heat *= 0.985) {
    for (const [a, b] of pairs) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = ((d - (a.size + b.size + 50)) / d) * 0.07 * heat;
      a.vx += dx * pull; a.vy += dy * pull;
      b.vx -= dx * pull; b.vy -= dy * pull;
    }
    for (let i = 0; i < at.length; i++) {
      const a = at[i];
      for (let j = i + 1; j < at.length; j++) {
        const b = at[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = Math.max(dx * dx + dy * dy, 25);
        if (d2 > 250_000) continue;
        const push = (a.size * b.size * 34 * heat) / d2 / Math.sqrt(d2);
        a.vx -= dx * push; a.vy -= dy * push;
        b.vx += dx * push; b.vy += dy * push;
      }
      a.vx -= a.x * 0.006 * heat;
      a.vy -= a.y * 0.014 * heat;
    }
    for (const n of at) {
      n.vx *= 0.8; n.vy *= 0.8;
      n.x += n.vx; n.y += n.vy;
    }
  }

  const pad = 60;
  const xs = at.map((n) => n.x), ys = at.map((n) => n.y);
  const x = Math.min(0, ...xs) - pad, y = Math.min(0, ...ys) - pad;
  return {
    nodes: nodes.map((n, i) => ({ ...n, x: at[i].x, y: at[i].y, size: at[i].size })),
    box: { x, y, w: Math.max(0, ...xs) + pad - x, h: Math.max(0, ...ys) + pad - y },
  };
}
