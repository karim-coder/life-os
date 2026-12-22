"use client";

import { useState, useSyncExternalStore } from "react";
import { useLifeOS } from "@/store/life-os";
import { useSearch } from "@/lib/hooks";
import { Icon } from "./icon";
import { FocusRunner } from "./focus-runner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ITEM_TYPE_MAP, DOMAIN_MAP } from "@/lib/constants";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { useTheme } from "next-themes";

const emptySubscribe = () => () => {};

export function Topbar() {
  const { setQuickCaptureOpen, openItemDetail } = useLifeOS();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { data } = useSearch(q);
  const { resolvedTheme, setTheme } = useTheme();

  const results = data && q ? data : { items: [], projects: [], tags: [] };

  function updateSearch(value: string) {
    setQ(value);
    setOpen(value.length > 0);
  }

  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-4 sm:px-6 lg:px-8">
      {/* Search */}
      <Popover open={open && q.length > 0} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div className="relative w-full max-w-md">
            <Icon name="Search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="search"
              type="search"
              aria-label="Search everything"
              value={q}
              onChange={(e) => updateSearch(e.target.value)}
              onFocus={() => setOpen(q.length > 0)}
              placeholder="Search"
              className="h-9 border-transparent bg-muted pl-9 pr-12 [&::-webkit-search-cancel-button]:hidden"
            />
            <kbd className="absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-background sm:block px-1.5 py-0.5 text-xs text-muted-foreground">
              /
            </kbd>
          </div>
        </PopoverAnchor>
        <PopoverContent
          className="w-[min(420px,calc(100vw-2rem))] p-0"
          align="start"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <div className="max-h-[420px] overflow-y-auto p-2">
            {results.items.length === 0 && results.projects.length === 0 && results.tags.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No results for “{q}”</div>
            ) : (
              <>
                {results.projects.length > 0 && (
                  <div className="mb-2">
                    <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">Projects</div>
                    {results.projects.map((p: any) => (
                      <button
                        key={p.id}
                        onClick={() => { useLifeOS.getState().openProject(p.id); setOpen(false); setQ(""); }}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                      >
                        <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                        <span className="flex-1">{p.name}</span>
                      </button>
                    ))}
                  </div>
                )}
                {results.items.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">Items</div>
                    {results.items.map((i: any) => {
                      const m = ITEM_TYPE_MAP[i.type] || {};
                      return (
                        <button
                          key={i.id}
                          onClick={() => { openItemDetail(i.id); setOpen(false); setQ(""); }}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                        >
                          <Icon name={(m as any).icon || "Circle"} className="h-3.5 w-3.5" style={{ color: (m as any).color }} />
                          <span className="flex-1 truncate">{i.title}</span>
                          {DOMAIN_MAP[i.domain?.key] && <span className="text-xs text-muted-foreground">{DOMAIN_MAP[i.domain.key].short}</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </PopoverContent>
      </Popover>

      <div className="ml-auto flex items-center gap-2">
        <FocusRunner />
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          disabled={!mounted}
          aria-label={mounted && resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        >
          <Icon name={mounted && resolvedTheme === "dark" ? "Sun" : "Moon"} className="h-4 w-4" />
        </Button>

        <Button onClick={() => setQuickCaptureOpen(true)} className="hidden h-9 md:inline-flex">
          <Icon name="Plus" /> Quick add
          <kbd className="text-xs opacity-70">⌘K</kbd>
        </Button>
      </div>
    </header>
  );
}
