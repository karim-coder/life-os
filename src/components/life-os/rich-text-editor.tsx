"use client";

import {
  BlockTypeSelect, BoldItalicUnderlineToggles, ListsToggle, MDXEditor, UndoRedo, codeBlockPlugin, headingsPlugin,
  linkPlugin, listsPlugin, markdownShortcutPlugin, quotePlugin, toolbarPlugin,
} from "@mdxeditor/editor";
import "@mdxeditor/editor/style.css";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";

const plugins = [
  toolbarPlugin({ toolbarContents: () => <><BlockTypeSelect /><BoldItalicUnderlineToggles /><ListsToggle /><UndoRedo /></> }),
  headingsPlugin(), listsPlugin(), quotePlugin(), linkPlugin(), codeBlockPlugin(), markdownShortcutPlugin(),
];

/** Formatted writing, stored as Markdown. */
export function RichTextEditor({ value, onChange, placeholder }: { value: string; onChange: (markdown: string) => void; placeholder?: string }) {
  const { resolvedTheme } = useTheme();
  const [failed, setFailed] = useState(false);
  // Text it cannot parse is still editable, as plain Markdown.
  if (failed) return <Textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={16} aria-label="Entry" />;
  return (
    <div className="rich-text-editor-wrapper">
      <MDXEditor
        markdown={value}
        suppressHtmlProcessing
        onChange={(text, isNormalizing) => { if (!isNormalizing) onChange(text); }}
        onError={() => setFailed(true)}
        placeholder={placeholder}
        className={resolvedTheme === "dark" ? "dark-theme" : ""}
        contentEditableClassName="min-h-[50vh]"
        plugins={plugins}
      />
    </div>
  );
}
