import { useCallback } from "react";
import { renameWorkspaceTag, saveWorkspaceTags, updateEntryMetadata } from "../../../platform/workspace";
import type { UpdateEntryMetadataInput } from "../../../platform/workspace";
import type { WorkspaceTree } from "../workspaceTypes";
import { DEFAULT_TAG_COLOR } from "@marnote/core";

type Props = {
  tree: WorkspaceTree | null;
  mutate: (task: () => Promise<void>) => Promise<void>;
  setError: (error: string) => void;
};

export function useWorkspaceTags({ tree, mutate, setError }: Props) {
  const updateMetadata = useCallback(
    (path: string, metadata: UpdateEntryMetadataInput) =>
      mutate(async () => {
        if (!tree) return;
        try {
          setError("");
          await updateEntryMetadata(tree.path, path, metadata);
          if (metadata.tags) {
            const tags = { ...(tree.tags ?? {}) };
            metadata.tags.forEach((tag) => {
              if (!tags[tag]) tags[tag] = DEFAULT_TAG_COLOR;
            });
            await saveWorkspaceTags(tree.path, tags);
          }
        } catch (e) {
          setError(String(e));
        }
      }),
    [tree, mutate, setError]
  );

  const updateTagColor = useCallback(
    (name: string, color: string) =>
      mutate(async () => {
        if (!tree) return;
        try {
          setError("");
          await saveWorkspaceTags(tree.path, { ...(tree.tags ?? {}), [name]: color });
        } catch (e) {
          setError(String(e));
        }
      }),
    [tree, mutate, setError]
  );

  const editTag = useCallback(
    (oldName: string, newName: string, color: string) =>
      mutate(async () => {
        if (!tree) return;
        try {
          setError("");
          await renameWorkspaceTag(tree.path, oldName, newName, color);
        } catch (e) {
          setError(String(e));
        }
      }),
    [tree, mutate, setError]
  );

  return { updateMetadata, updateTagColor, editTag };
}