import {
  findWorkspaceLink as coreFindWorkspaceLink,
  flattenEntries,
  relativeWorkspaceLink,
  resolveWorkspaceLink,
  type Entry,
} from "@marnote/core";

function resolveSameOriginUrl(href: string): string[] {
  try {
    const url = new URL(href, window.location.href);
    const localHost = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
    if (url.origin === window.location.origin || localHost) {
      return [url.pathname, url.pathname.replace(/^\//, "")];
    }
  } catch {
    // Not a valid absolute URL
  }
  return [];
}

export function findWorkspaceLink(entries: Entry[], from: string, href: string): Entry | undefined {
  const available = new Map(flattenEntries(entries).map(entry => [entry.path, entry]));
  const candidates = [href, ...resolveSameOriginUrl(href)];
  for (const candidate of candidates) {
    const resolved = resolveWorkspaceLink(from, candidate);
    if (resolved) {
      const entry = available.get(resolved.path);
      if (entry) return entry;
    }
    if (candidate.startsWith("/")) {
      const relative = resolveWorkspaceLink(from, candidate.slice(1));
      if (relative) {
        const relativeEntry = available.get(relative.path);
        if (relativeEntry) return relativeEntry;
      }
    }
  }
  return undefined;
}

export { flattenEntries, relativeWorkspaceLink, resolveWorkspaceLink, type Entry };
export { coreFindWorkspaceLink as findWorkspaceLinkCore };
