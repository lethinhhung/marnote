import type { Entry } from "../../../shared/domain/workspace";
import { findWorkspaceLink } from "./workspaceLinks";
import { isExternalUrl, normalizeLinkUrl, openExternalLink } from "./linkUrl";

export function navigateHref({
  entries,
  path,
  onNavigate,
  value,
}: {
  entries: Entry[];
  path: string;
  onNavigate: (path: string, kind: "file" | "directory") => void;
  value: string;
}) {
  const target = findWorkspaceLink(entries, path, value);
  if (target) {
    onNavigate(target.path, target.kind);
    return;
  }
  const normalized = normalizeLinkUrl(value);
  if (isExternalUrl(normalized)) {
    void openExternalLink(normalized);
  }
}
