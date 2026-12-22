"use client";

import { useState } from "react";
import { useCreateReview, useReviews } from "@/lib/hooks";
import { dayKey } from "@/lib/dates";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useLifeOS } from "@/store/life-os";
import { Button } from "@/components/ui/button";
import { Icon } from "./icon";
import { SectionCard } from "./layout";

export const MOODS = [
  { value: 1, icon: "Frown", label: "Low" },
  { value: 2, icon: "Annoyed", label: "Meh" },
  { value: 3, icon: "Meh", label: "Okay" },
  { value: 4, icon: "Smile", label: "Good" },
  { value: 5, icon: "Laugh", label: "Great" },
];
export const ENERGY = [
  { value: 1, icon: "BatteryWarning", label: "Drained" },
  { value: 2, icon: "BatteryLow", label: "Low" },
  { value: 3, icon: "BatteryMedium", label: "Steady" },
  { value: 4, icon: "BatteryFull", label: "Strong" },
  { value: 5, icon: "Zap", label: "Charged" },
];

export function ScalePicker({ label, options, value, onChange }: { label: string; options: typeof MOODS; value: number | null; onChange: (value: number) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm text-muted-foreground">{label}</legend>
      <div className="flex gap-1">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={cn("flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md py-2 text-xs", value === o.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}>
            <Icon name={o.icon} className="h-5 w-5" />
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function MoodCheckIn() {
  const create = useCreateReview();
  const setView = useLifeOS((s) => s.setView);
  const { data } = useReviews("daily");
  const [mood, setMood] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const today = data?.reviews.find((r: any) => dayKey(r.date) === dayKey());

  if (today) {
    const m = MOODS.find((m) => m.value === today.mood);
    return (
      <SectionCard title="Checked in">
        <p className="flex items-center gap-2.5 text-sm">
          <Icon name={m?.icon ?? "Check"} className="h-6 w-6 text-primary" />
          <span>
            {m ? `Feeling ${m.label.toLowerCase()}` : "Reflection saved"}
            {today.energy ? `, energy ${ENERGY[today.energy - 1].label.toLowerCase()}` : ""}
          </span>
        </p>
        <button onClick={() => setView("reviews")} className="mt-3 text-sm font-medium text-primary hover:underline">Write about today</button>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="How are you?">
      <div className="space-y-3">
        <ScalePicker label="Mood" options={MOODS} value={mood} onChange={setMood} />
        <ScalePicker label="Energy" options={ENERGY} value={energy} onChange={setEnergy} />
      </div>
      <Button
        size="sm"
        className="mt-4 w-full"
        disabled={(mood == null && energy == null) || create.isPending}
        onClick={() =>
          create.mutate(
            { type: "daily", date: new Date().toISOString(), status: "completed", mood, energy },
            { onSuccess: () => notify.success("Checked in"), onError: (e) => notify.error(e.message) },
          )
        }
      >
        {create.isPending ? "Saving…" : "Check in"}
      </Button>
    </SectionCard>
  );
}
