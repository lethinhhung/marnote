function formatTimestamp(ms?: number): string | null {
  if (!ms) return null;
  return new Date(ms).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

type Props = { createdMs?: number; updatedMs?: number };

export function TreeRowTimestamps({ createdMs, updatedMs }: Props) {
  const created = formatTimestamp(createdMs);
  const updated = formatTimestamp(updatedMs);
  if (!created && !updated) return null;
  return (
    <span className="tree-folder-timestamps" aria-hidden="true">
      {created && <span className="tree-folder-timestamp">{created}</span>}
      {updated && <span className="tree-folder-timestamp">{updated}</span>}
    </span>
  );
}
