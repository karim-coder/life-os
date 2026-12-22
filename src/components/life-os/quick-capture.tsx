"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLifeOS } from "@/store/life-os";
import { useQuickCapture, useCreateItem, useDomains, useProjects } from "@/lib/hooks";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Icon } from "./icon";
import { ITEM_TYPES, ITEM_TYPE_MAP } from "@/lib/constants";
import { notify } from "@/lib/toast";
import { QuickPreview, quickFields } from "./quick-line";
import { cn } from "@/lib/utils";

const QUICK_TYPES = ["note", "task", "idea", "journal", "bookmark", "contact"] as const;
const emptySubscribe = () => () => {};

/** Detect macOS for displaying correct modifier symbols */
function useIsMac() {
  return useSyncExternalStore(
    emptySubscribe,
    () => navigator.platform?.toUpperCase().includes("MAC") ?? false,
    () => false,
  );
}

/** Reusable kbd badge component for shortcut hints */
function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs font-medium leading-none text-muted-foreground",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function QuickCapture() {
  const { quickCaptureOpen, setQuickCaptureOpen, openItemEditor } = useLifeOS();
  const capture = useQuickCapture();
  const create = useCreateItem();
  const { data: domData } = useDomains();
  const { data: projData } = useProjects();
  const [text, setText] = useState("");
  const [type, setType] = useState<(typeof QUICK_TYPES)[number]>("task");
  const [domainId, setDomainId] = useState<string>("");
  const [projectId, setProjectId] = useState<string>("");
  const [wasOpen, setWasOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const isMac = useIsMac();

  const mod = isMac ? "⌘" : "Ctrl+";

  // reset form when opening (render-time state adjustment)
  if (quickCaptureOpen !== wasOpen) {
    setWasOpen(quickCaptureOpen);
    if (quickCaptureOpen) {
      setText("");
      setType("task");
      setDomainId("");
      setProjectId("");
    }
  }

  useEffect(() => {
    if (quickCaptureOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [quickCaptureOpen]);

  // global hotkey Cmd/Ctrl+K
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickCaptureOpen(true);
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setQuickCaptureOpen]);

  const domains = domData?.domains || [];
  const projects = projData?.projects || [];

  const parsed = quickFields(text);
  // Something with a day already has its place, so it skips the inbox.
  const planned = !!parsed.dueDate;

  async function submit(captureMode = !planned) {
    if (!text.trim() || capture.isPending || create.isPending) return;
    const fields = { ...parsed, type, domainId: domainId || null, projectId: projectId || null };
    try {
      if (captureMode) {
        await capture.mutateAsync(fields);
      } else {
        await create.mutateAsync({ ...fields, status: "active" });
      }
      setText("");
      notify.success(captureMode ? "Saved to inbox" : `${ITEM_TYPE_MAP[type].name} added`);
    } catch (e: any) {
      notify.error(e.message || "Failed");
    }
  }

  return (
    <Dialog open={quickCaptureOpen} onOpenChange={setQuickCaptureOpen}>
      <DialogContent className="gap-0 p-0 sm:max-w-[560px]" showCloseButton={false}>
        <DialogHeader className="sr-only">
          <DialogTitle>Quick add</DialogTitle>
          <DialogDescription>Add a task, note or idea.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <span className="font-display font-semibold">Quick add</span>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
              <Kbd>{mod}K</Kbd>
            </span>
            <DialogClose className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
              <Icon name="X" className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogClose>
          </div>
        </div>

        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !(e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              submit();
            }
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              submit(false);
            }
            // Alt+1–6 picks a type; plain digits stay typeable.
            const n = /^Digit([1-6])$/.exec(e.code);
            if (e.altKey && n) {
              e.preventDefault();
              setType(QUICK_TYPES[Number(n[1]) - 1]);
            }
          }}
          aria-label="What do you want to remember?"
          placeholder="Pay rent friday 9am !high #home"
          rows={3}
          className="w-full resize-none bg-transparent px-4 py-3 text-base outline-none placeholder:text-muted-foreground"
        />

        <div className="min-h-9 px-4 pb-3"><QuickPreview text={text} /></div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
          {/* type chips with number shortcuts */}
          <div className="flex flex-wrap gap-1">
            {QUICK_TYPES.map((t) => {
              const m = ITEM_TYPE_MAP[t];
              return (
                <button
                  key={t}
                  aria-pressed={type === t}
                  onClick={() => setType(t)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm",
                    type === t ? "border-primary bg-accent font-medium" : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <Icon name={m.icon} style={{ color: m.color }} />
                  {m.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 pb-3">
          <select
            value={domainId}
            onChange={(e) => setDomainId(e.target.value)}
            className="h-8 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm sm:flex-none"
          >
            <option value="">No domain</option>
            {domains.map((d: any) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="h-8 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm sm:flex-none"
          >
            <option value="">No project</option>
            {projects.map((p: any) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            onClick={() => { setQuickCaptureOpen(false); openItemEditor({ ...parsed, title: text.trim() ? parsed.title : "", type, domainId, projectId }); }}
            className="ml-auto text-sm font-medium text-primary hover:underline"
          >
            More fields
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
          <p className="hidden items-center gap-3 text-xs text-muted-foreground sm:flex">
            <span><Kbd>Enter</Kbd> to save</span>
            <span><Kbd>{isMac ? "⌥" : "Alt+"}1–{QUICK_TYPES.length}</Kbd> to pick a type</span>
          </p>
          <div className="ml-auto flex gap-2">
            {!planned && <Button size="sm" variant="outline" disabled={!text.trim()} onClick={() => submit(false)} title={`${mod}Enter`}>Skip the inbox</Button>}
            <Button size="sm" disabled={!text.trim() || capture.isPending || create.isPending} onClick={() => submit()}>
              {capture.isPending || create.isPending ? "Saving…" : planned ? `Add ${ITEM_TYPE_MAP[type].name.toLowerCase()}` : "Save to inbox"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
