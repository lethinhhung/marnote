import { PanelBottom, PanelBottomDashed } from "lucide-react";
import { toggleLinkedMentions, useLinkedMentionsVisible } from "../../features/editor/links/linkedMentionsPreference";

export function LinkedMentionsToggle() {
  const visible = useLinkedMentionsVisible();
  const Icon = visible ? PanelBottom : PanelBottomDashed;

  return (
    <button
      className="header-markdown linked-mentions-toggle"
      type="button"
      aria-label="Linked mentions"
      aria-pressed={visible}
      title={visible ? "Hide linked mentions" : "Show linked mentions"}
      onClick={toggleLinkedMentions}
    >
      <Icon size={14} aria-hidden="true" />
      <span>Mentions</span>
    </button>
  );
}
