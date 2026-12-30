import { useCallback, useState } from "react";
import { emptyTrash as emptyTrashApi, listTrash, restoreTrash } from "../../../platform/workspace";
import type { TrashItem } from "../../../platform/workspace";
import type { WorkspaceTree } from "../workspaceTypes";

type Props = {
  tree: WorkspaceTree | null;
  setError: (error: string) => void;
  refresh: () => Promise<void>;
};

export function useWorkspaceTrash({ tree, setError, refresh }: Props) {
  const [trash, setTrash] = useState<TrashItem[]>([]);

  const refreshTrash = useCallback(async () => {
    setTrash([]);
    if (tree) {
      try {
        setTrash(await listTrash(tree.path));
      } catch (e) {
        setError(String(e));
      }
    }
  }, [tree?.path, setError]);

  const restore = async (id: string) => {
    if (!tree) return;
    try {
      await restoreTrash(tree.path, id);
      await refresh();
      await refreshTrash();
    } catch (e) {
      setError(String(e));
    }
  };

  const empty = async () => {
    if (!tree) return;
    try {
      await emptyTrashApi(tree.path);
      setTrash([]);
    } catch (e) {
      setError(String(e));
    }
  };

  return { trash, refreshTrash, restore, empty };
}
