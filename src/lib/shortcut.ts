/** True when a plain key press is meant for the page, not for text or a dialog. */
export function isShortcut(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return false;
  return !document.activeElement?.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox], [role=menu]");
}
