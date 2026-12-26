import type { SearchFilter } from "./searchQuery.js";

export function normalize(text: string): string {
  return text.toLocaleLowerCase();
}

/** Build the query string used to highlight the matched excerpt for a search result source. */
export function excerptQueryFor(filter: SearchFilter, source: string | undefined): string {
  if (source === "Tag" && filter.tag) return `${filter.tag} ${filter.text}`.trim();
  if (source === "Folder" && filter.folder) return `${filter.folder} ${filter.text}`.trim();
  if (filter.text) return filter.text;
  return "";
}

function buildLowerToOriginalMap(sourceText: string): number[] {
  const lower = sourceText.toLocaleLowerCase();
  const map = new Array<number>(lower.length);
  let lowerIdx = 0;
  for (let origIdx = 0; origIdx < sourceText.length; origIdx++) {
    const ch = sourceText[origIdx];
    const lowerCh = ch.toLocaleLowerCase();
    for (let i = 0; i < lowerCh.length; i++) {
      if (lowerIdx < lower.length) map[lowerIdx++] = origIdx;
    }
  }
  return map;
}

export function makeExcerpt(sourceText: string, query: string): string {
  const words = query.split(/\s+/).filter(Boolean).map(normalize);
  if (!words.length) {
    const trimmed = sourceText.replace(/\s+/g, " ").trim();
    return trimmed.slice(0, 140) + (trimmed.length > 140 ? "…" : "");
  }
  const lowerText = normalize(sourceText);
  const lowerToOrig = buildLowerToOriginalMap(sourceText);
  const matches: { origStart: number; origEnd: number }[] = [];
  for (const word of words) {
    let idx = lowerText.indexOf(word);
    while (idx >= 0) {
      const origStart = lowerToOrig[idx];
      const origEnd = lowerToOrig[Math.min(idx + word.length - 1, lowerToOrig.length - 1)] + 1;
      matches.push({ origStart, origEnd });
      idx = lowerText.indexOf(word, idx + 1);
    }
  }
  if (!matches.length) return "";
  matches.sort((a, b) => a.origStart - b.origStart);
  const first = matches[0];
  const last = matches[matches.length - 1];
  const start = Math.max(0, first.origStart - 55);
  const end = Math.min(sourceText.length, last.origEnd + 85);
  return `${start ? "…" : ""}${sourceText.slice(start, end).replace(/\s+/g, " ").trim()}${end < sourceText.length ? "…" : ""}`;
}