import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import type { CopyNoteValue } from "./searchActions";

export function HeaderPathMenu({ onCopy }: { onCopy: (value: CopyNoteValue) => void }) {
  const [pathMenuOpen, setPathMenuOpen] = useState(false);
  const pathMenu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pathMenuOpen) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (!pathMenu.current?.contains(event.target as Node)) setPathMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPathMenuOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape);
    };
  }, [pathMenuOpen]);

  return (
    <div className="header-path-menu" ref={pathMenu}>
      <button
        className="header-path-trigger"
        type="button"
        aria-label="Copy note link or path"
        title="Copy note link or path"
        aria-haspopup="menu"
        aria-expanded={pathMenuOpen}
        onClick={() => setPathMenuOpen(open => !open)}
      >
        <Copy size={14} />
      </button>
      {pathMenuOpen && (
        <div className="header-path-options" role="menu">
          <button type="button" role="menuitem" onClick={() => { onCopy("link"); setPathMenuOpen(false); }}>
            Copy internal link
          </button>
          <button type="button" role="menuitem" onClick={() => { onCopy("relative-path"); setPathMenuOpen(false); }}>
            Copy relative path
          </button>
          <button type="button" role="menuitem" onClick={() => { onCopy("full-path"); setPathMenuOpen(false); }}>
            Copy full path
          </button>
        </div>
      )}
    </div>
  );
}
