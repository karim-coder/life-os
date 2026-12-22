"use client";

import { useState } from "react";
import { DOMAINS, type DomainKey } from "@/lib/constants";
import { slice } from "@/components/life-os/life-wheel";

const EXAMPLES: Record<DomainKey, [string, string][]> = {
  time_action: [["Task", "Book flights to Tokyo"], ["Project", "Two weeks in Japan"], ["Idea", "Learn to sail"]],
  network: [["Event", "Dinner with Sarah, Saturday 19:00"], ["Contact", "Marcus, last spoke 30 days ago"], ["Reminder", "Mum’s birthday, 18 April"]],
  admin: [["Task", "Water the plants, every week"], ["Document", "Home insurance, renews in March"], ["Task", "Replace the kitchen filter"]],
  growth: [["Book", "Piranesi, page 120 of 272"], ["Habit", "Read 20 pages, 21 days in a row"], ["Note", "What I learned about glazes"]],
  wealth: [["Bill", "Rent, $1,450 on Friday"], ["Subscriptions", "$28 a month"], ["Goal", "Emergency fund, $3,200 of $10,000"]],
  creativity: [["Film", "Past Lives, to watch"], ["Idea", "A glaze like wet stone"], ["Task", "Sort out the photo library"]],
  health: [["Task", "Long run, 12 km easy"], ["Habit", "Two litres of water"], ["Event", "Dentist, 3 January 10:00"]],
  mind_soul: [["Journal", "A good run"], ["Habit", "Meditate, 13 days in a row"], ["Review", "Mood: good, energy: steady"]],
};

/** The eight parts of a life. Point at one, or tab to it, to see what lives there. */
export function HeroWheel() {
  const [active, setActive] = useState<DomainKey>("time_action");
  const domain = DOMAINS.find((d) => d.key === active)!;

  return (
    <div className="mx-auto w-full max-w-md">
      <svg viewBox="-2 -2 104 104" className="block w-full" role="group" aria-label="Eight parts of life">
        {DOMAINS.map((d, i) => {
          const angle = ((i + 0.5) / DOMAINS.length) * Math.PI * 2;
          const on = d.key === active;
          return (
            <g
              key={d.key}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={d.name}
              onMouseEnter={() => setActive(d.key)}
              onFocus={() => setActive(d.key)}
              onClick={() => setActive(d.key)}
              className="group cursor-pointer outline-none"
            >
              <path d={slice(i, 17, 50, 1.4)} fill={d.color} fillOpacity={on ? 1 : 0.2} className="group-focus-visible:stroke-ring" strokeWidth="1" />
              <text
                x={(50 + 35 * Math.sin(angle)).toFixed(2)}
                y={(50 - 35 * Math.cos(angle) + 1.6).toFixed(2)}
                textAnchor="middle"
                fontSize="4.6"
                fontWeight="600"
                fill={on ? "#fff" : "var(--foreground)"}
              >
                {d.short}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-6 min-h-36" aria-live="polite">
        <p className="font-display text-lg font-semibold">{domain.name}</p>
        <ul className="mt-2 divide-y divide-border border-y border-border text-sm">
          {EXAMPLES[active].map(([type, text]) => (
            <li key={text} className="flex gap-4 py-2">
              <span className="w-24 shrink-0 text-muted-foreground">{type}</span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
