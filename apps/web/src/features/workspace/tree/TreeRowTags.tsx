import { requestTagEdit } from "../../../shared/ui/tagEditRequest";
import { tagStyle } from "../../../shared/ui/tagStyle";

type Props = { tags: string[]; tagColors: Record<string, string> };

export function TreeRowTags({ tags, tagColors }: Props) {
  return (
    <span className="tree-folder-tags">
      {tags.map(tag => (
        <span
          key={tag}
          role="button"
          tabIndex={0}
          className="tree-folder-tag"
          style={tagStyle(tagColors[tag] ?? "#526b58")}
          onClick={event => { event.stopPropagation(); requestTagEdit(tag); }}
          onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); requestTagEdit(tag); } }}
          title={`Edit ${tag}`}
        >
          #{tag}
        </span>
      ))}
    </span>
  );
}
