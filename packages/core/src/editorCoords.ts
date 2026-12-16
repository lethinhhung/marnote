export interface EditorCoords {
  top: number;
  bottom: number;
  left: number;
  right?: number;
}

export interface EditorViewLike {
  coordsAtPos(position: number): EditorCoords;
}

export function calculateSlashPosition(
  editor: EditorViewLike,
  position: number,
  matchingCount: number,
): { top: number; left: number; maxHeight: number } {
  const cursor = editor.coordsAtPos(position);
  const below = window.innerHeight - cursor.bottom - 12;
  const above = cursor.top - 12;
  const opensAbove = above > below;
  const maxHeight = Math.max(60, Math.min(340, (opensAbove ? above : below) - 12));
  const menuHeight = Math.min(maxHeight, 40 + matchingCount * 45);
  return {
    top: Math.max(12, opensAbove ? cursor.top - menuHeight - 6 : cursor.bottom + 6),
    left: Math.max(12, Math.min(cursor.left, window.innerWidth - 282)),
    maxHeight,
  };
}
