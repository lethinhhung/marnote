import { calculateSlashPosition } from "@marnote/core";
import { matchingSlashIds } from "./SlashMenu";

export function slashPosition(editor: { view: { coordsAtPos: (pos: number) => { top: number; bottom: number; left: number } } }, position: number, query: string) {
  return calculateSlashPosition(editor.view, position, matchingSlashIds(query).length);
}
