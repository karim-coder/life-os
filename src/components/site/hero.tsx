"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DOMAINS, type DomainKey } from "@/lib/constants";
import { hue } from "@/lib/site-colors";

const EXAMPLES: Record<DomainKey, string[]> = {
  time_action: ["Book flights to Tokyo", "Two hours of deep work", "Learn to sail, one day"],
  network: ["Dinner with Sarah, Saturday", "Call Marcus, it’s been a month", "Mum’s birthday, 18 April"],
  admin: ["Water the plants, weekly", "Home insurance, due in March", "Replace the kitchen filter"],
  growth: ["Piranesi, page 120 of 272", "Read, 21 days in a row", "What I learned about glazes"],
  wealth: ["Rent, $1,450 on Friday", "Subscriptions, $28 a month", "Emergency fund, 32% there"],
  creativity: ["Past Lives, to watch", "A glaze like wet stone", "Sort out the photo library"],
  health: ["Long run, 12 km easy", "Two litres of water", "Dentist, 3 January"],
  mind_soul: ["A good run, journal", "Meditate, 13 days in a row", "Mood today: good"],
};

const RIM = "fill-[oklch(0.2_0.03_168)] dark:fill-[oklch(0.13_0.015_168)]";
const N = DOMAINS.length;
const STEP = 360 / N;
const REST = 270; // the chosen slice stops at nine o'clock, facing the headline
const mod = (n: number, m: number) => ((n % m) + m) % m;
const point = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`;
};
/** A ring segment centred on twelve o'clock, with straight, even gaps. */
function segment(outer: number, gap = 0.55) {
  const inner = 24.5;
  const o = STEP / 2 - (gap / outer) * 57.3;
  const i = STEP / 2 - (gap / inner) * 57.3;
  return `M${point(inner, -i)}L${point(outer, -o)}A${outer} ${outer} 0 0 1 ${point(outer, o)}L${point(inner, i)}A${inner} ${inner} 0 0 0 ${point(inner, -i)}Z`;
}
/** Turn that brings slice i to rest. */
const turnFor = (i: number) => REST - i * STEP;
/** The slice at rest, or closest to it, for a given turn. */
const nearest = (turn: number) => mod(Math.round((REST - turn) / STEP), N);

export function Hero({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  const [turn, setTurn] = useState(turnFor(0));
  const [active, setActive] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const raf = useRef(0);
  const live = useRef({ turn: turnFor(0), speed: 0 });
  const drag = useRef<{ angle: number; time: number; moved: number } | null>(null);

  /** Spring towards a resting turn. The colour only changes once the wheel is slow, so it never flashes. */
  const settle = useCallback((target: number) => {
    cancelAnimationFrame(raf.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      live.current = { turn: target, speed: 0 };
      setTurn(target);
      setActive(nearest(target));
      return;
    }
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const s = live.current;
      s.speed += ((target - s.turn) * 38 - s.speed * 10.5) * dt;
      s.turn += s.speed * dt;
      if (Math.abs(s.speed) < 120) setActive(nearest(s.turn));
      if (Math.abs(target - s.turn) < 0.05 && Math.abs(s.speed) < 0.5) {
        live.current = { turn: target, speed: 0 };
        setTurn(target);
        return;
      }
      setTurn(s.turn);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const go = (i: number) => {
    const delta = mod(turnFor(i) - live.current.turn + 180, 360) - 180;
    settle(live.current.turn + delta);
  };

  const angleAt = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return (Math.atan2(e.clientX - r.x - r.width / 2, r.y + r.height / 2 - e.clientY) * 180) / Math.PI;
  };

  const domain = DOMAINS[active];

  return (
    <div className="flood relative overflow-hidden" style={hue(domain.key)}>
      {header}
      <div className="mx-auto grid max-w-7xl items-center gap-x-8 gap-y-10 px-5 pb-14 pt-8 sm:px-8 lg:min-h-[43rem] lg:grid-cols-[1fr_minmax(0,40rem)] lg:pb-20 lg:pt-6">
        <div className="relative z-10">{children}</div>

        <div className="relative mx-auto w-full max-w-[40rem] lg:-mr-10 lg:w-[calc(100%+2.5rem)] lg:max-w-none">
          <div className="relative">
          <svg
            ref={svg}
            viewBox="0 0 100 100"
            role="slider"
            tabIndex={0}
            aria-label="Parts of life"
            aria-orientation="horizontal"
            aria-valuemin={1}
            aria-valuemax={N}
            aria-valuenow={active + 1}
            aria-valuetext={`${domain.name}: ${EXAMPLES[domain.key].join("; ")}`}
            className="block w-full cursor-grab touch-pan-y [&:not(:focus-visible)]:outline-none select-none rounded-full active:cursor-grabbing"
            onKeyDown={(e) => {
              const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
              if (!by) return;
              e.preventDefault();
              go(mod(nearest(live.current.turn) + by, N));
            }}
            onPointerDown={(e) => {
              if (e.button) return;
              cancelAnimationFrame(raf.current);
              live.current.speed = 0;
              drag.current = { angle: angleAt(e), time: performance.now(), moved: 0 };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              const angle = angleAt(e);
              const now = performance.now();
              const by = mod(angle - d.angle + 180, 360) - 180;
              const s = live.current;
              s.turn += by;
              s.speed = s.speed * 0.6 + (by / Math.max(8, now - d.time)) * 1000 * 0.4;
              drag.current = { angle, time: now, moved: d.moved + Math.abs(by) };
              setTurn(s.turn);
              if (Math.abs(s.speed) < 120) setActive(nearest(s.turn));
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              drag.current = null;
              if (!d) return;
              if (d.moved < 3) return go(nearest(live.current.turn + REST - angleAt(e)));
              // Throw it: land on the slice its speed would carry it to.
              const speed = performance.now() - d.time > 80 ? 0 : Math.max(-1600, Math.min(1600, live.current.speed));
              live.current.speed = speed;
              settle(turnFor(Math.round((REST - live.current.turn - speed * 0.35) / STEP)));
            }}
            onPointerCancel={() => {
              drag.current = null;
              settle(turnFor(Math.round((REST - live.current.turn) / STEP)));
            }}
          >
            <circle cx="50" cy="50" r="46.6" className={RIM} />
            {/* The rim, drawn first so it follows the slice that steps out. */}
            {DOMAINS.map((d, i) => {
              const near = Math.max(0, 1 - Math.abs(mod(i * STEP + turn - REST + 180, 360) - 180) / STEP);
              return near > 0 && <path key={d.key} d={segment(46.4 + near * 3.4, -0.55)} transform={`rotate(${(i * STEP + turn).toFixed(2)} 50 50)`} className={RIM} />;
            })}
            {DOMAINS.map((d, i) => {
              const at = i * STEP + turn;
              const far = Math.abs(mod(at - REST + 180, 360) - 180);
              const near = Math.max(0, 1 - far / STEP);
              const right = mod(at, 360) < 180; // turn labels over on the far side so they stay upright
              return (
                <g key={d.key} transform={`rotate(${at.toFixed(2)} 50 50)`} className="vivid" style={hue(d.key)}>
                  <path d={segment(45.4 + near * 3.3)} fill="var(--vivid)" />
                  <text
                    transform={`translate(50 ${15 - near * 1.6}) rotate(${right ? -90 : 90})`}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={4.1 + near * 0.7}
                    fontWeight="650"
                    fill="oklch(0.17 0.03 168)"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {d.short}
                  </text>
                </g>
              );
            })}
            <circle cx="50" cy="50" r="22.6" fill="var(--card)" />
          </svg>
          <div className="pointer-events-none absolute left-1/2 top-1/2 flex aspect-square w-[42%] rounded-full bg-card -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center text-center text-card-foreground">
            <p key={domain.key} className="arrive font-display px-2 text-lg font-bold leading-[1.05] sm:text-3xl">{domain.name}</p>
            <ul key={`${domain.key}-list`} className="arrive mt-3 hidden space-y-1 px-4 text-[15px] leading-snug text-muted-foreground sm:block lg:text-base">
              {EXAMPLES[domain.key].map((t) => <li key={t}>{t}</li>)}
            </ul>
          </div>
          </div>
          <p className="mt-3 text-center font-medium">Drag the wheel to look around</p>
          <ul className="mt-4 space-y-1 text-center text-sm sm:hidden" aria-hidden>
            {EXAMPLES[domain.key].map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}
