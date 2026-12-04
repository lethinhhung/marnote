import { useEffect, useRef, useState } from "react";
import { ChevronDown, FileText } from "lucide-react";
import type { WorkspaceTree } from "../domain/workspace";
import type { CopyNoteValue } from "./searchActions";
import { HeaderPathMenu } from "./HeaderPathMenu";

export function HeaderLocation({ tree, path, onCopy }: {
  tree: WorkspaceTree | null;
  path: string;
  onCopy: (value: CopyNoteValue) => void;
}) {
  const [pathOverflow, setPathOverflow] = useState(false);
  const pathLocation = useRef<HTMLDivElement>(null);
  const parts = path.split("/").filter(Boolean);

  useEffect(() => {
    const location = pathLocation.current;
    if (!path || !location) {
      setPathOverflow(false);
      return;
    }
    const measure = () => setPathOverflow(location.scrollWidth > location.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(location);
    if (location.parentElement) observer.observe(location.parentElement);
    measure();
    return () => observer.disconnect();
  }, [path, tree?.path]);

  return (
    <div className={`address${pathOverflow ? " address-path-overflow" : ""}`}>
      <span className="address-brand">
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#526b58" />
          <text x="50%" y="54%" dominantBaseline="middle" textAnchor="middle">m</text>
        </svg>
        <b>Marnote</b>
      </span>

      <div ref={pathLocation} className="address-path-region">
        <div className={`address-location${path ? "" : " address-workspace-location"}`} aria-label="Current location">
          {parts.length === 0 && <span className="address-part">{tree?.name || "No workspace"}</span>}
          {parts.map((part, index) => {
            const folderPath = parts.slice(0, index + 1).join("/");
            return (
              <span className="address-part" key={part + index}>
                <span className="address-separator">/</span>
                {index === parts.length - 1 ? (
                  <span className="address-current"><FileText size={14} />{part}</span>
                ) : (
                  <button
                    className="address-folder"
                    type="button"
                    onClick={() => document.dispatchEvent(new CustomEvent("marnote-navigate-folder", { detail: folderPath }))}
                    aria-label={`Focus folder ${folderPath}`}
                    title={`Focus ${folderPath} in Explorer`}
                  >
                    {part}
                  </button>
                )}
              </span>
            );
          })}
        </div>
        {pathOverflow && <CollapsedHeaderPath parts={parts} />}
      </div>
      {path && <HeaderPathMenu onCopy={onCopy} />}
    </div>
  );
}

function CollapsedHeaderPath({ parts }: { parts: string[] }) {
  return (
    <div className="address-path-controls">
      <details
        className="address-path-collapsed"
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            event.currentTarget.removeAttribute("open");
          }
        }}
      >
        <summary aria-label={`Show path for ${parts.at(-1)}`} title="Show note path">
          <span>{parts.at(-1)}</span>
          <ChevronDown size={13} />
        </summary>
        <div className="address-path-options" role="menu">
          {parts.slice(0, -1).map((part, index) => {
            const folderPath = parts.slice(0, index + 1).join("/");
            return (
              <button
                type="button"
                role="menuitem"
                key={folderPath}
                onClick={event => {
                  event.currentTarget.closest("details")?.removeAttribute("open");
                  document.dispatchEvent(new CustomEvent("marnote-navigate-folder", { detail: folderPath }));
                }}
              >
                {part}
              </button>
            );
          })}
          <span className="address-path-current">{parts.at(-1)}</span>
        </div>
      </details>
    </div>
  );
}
