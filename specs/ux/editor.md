# Editor

## Editing

- Web Markdown source view shows the current draft when active.
- Notes open in tabs; closing the active tab saves and selects the most recent remaining tab.
- Edit the title in place; Enter or blur commits. `.md` is shown separately.
- **Markdown** toggles source view; **Copy MD** copies the draft. Saving behavior is defined in [Saving](saving.md).
- External edits show **Load external version** and **Keep mine** options.

## Viewing

- Provide accessible zoom controls from 80% to 150% in 10% steps, with current percentage, increase, decrease, and reset actions. Support `⌘+` / `Ctrl++`, `⌘-` / `Ctrl+-`, and `⌘0` / `Ctrl+0` while the editor is active.
- Zoom the note title and content in formatted and source views. Keep zoom consistent across notes, views, and app restarts; leave interface sizing and saved content unchanged.

## Blocks and links

- On desktop, the toolbar and `/` menu insert text, headings, lists, tasks, quotes, code, tables, links, emoji, and dividers. Slash results support arrow keys, Enter, and Escape. On web, `/emoji` opens the emoji picker.
- Selecting **Emoji** from the desktop `/` menu, or typing `/emoji` on web, opens an emoji picker at the editor cursor. Choosing an emoji inserts it as Unicode text in place of the command and returns focus to the editor; Escape or dismissal without a choice leaves the command unchanged.
- Typing a recognized `:shortcode:` replaces it with the matching Unicode emoji. Recognize every English emoji name exposed by the emoji picker, using underscores for spaces and punctuation. Support suggestions and replacement in every editable text block; use Up/Down and Enter to choose, and Escape to dismiss. Do not convert unknown names or rewrite shortcode-like text already present when a note is opened.
- Markdown paste is parsed. Blocks can be dragged; code can be copied. Table controls edit rows, columns, headers, and alignment. Wide content can wrap or scroll.
- Create web links with **Add web address link** in the toolbar or **Link** in the `/` menu. The dialog edits link text and a web address: it focuses the text field, ↓ moves to the address field, and Enter saves. Cancel or Escape closes the dialog and returns focus to the editor; moving focus outside also dismisses it.
- Create workspace links with **Link to a note or folder** in the toolbar or `/` menu. This opens a search-palette overlay showing note and folder names and paths; type to filter, use Up/Down to navigate, Enter to create the link, and Escape to close.
- Preserve selected text when adding either link type. With no selection, use the web address or workspace item's name as link text.
- Normalize bare web domains to HTTPS. Workspace links are portable relative Markdown paths resolved from the current note; moving an item does not rewrite links.
- Workspace links open notes or focus folders in Explorer. If a target no longer exists, identify it as unavailable and allow editing or removing the link without redirecting it.
- Hover or focus a link to show its destination: the address for web links, and the item name and path for workspace links. Offer **Open link**, destination-appropriate copy, **Edit**, and **Remove link** actions.
- Heading and footer expose note metadata; the footer also shows path, save state, and note statistics, including line count.
- With no note open, replace note-specific footer details with the workspace name; leave the footer empty when no workspace is open.

## Footer

- Keep the footer on one line. Below 950px, keep status, path, and counters visible; move timestamps to **Info** and tags, emoji, favorite, and save mode to **More**. Keep controls inline when space allows.
- Keep menus anchored and inside the window; flip below when needed and close on focus loss. Use square menu and favorite buttons, and label the emoji control **Add emoji**.

## Linked mentions

- Below note content, show incoming workspace links in a **Linked mentions** section. Each result shows its note name and path and opens that note. Show a brief loading state and an empty state when no notes link to the current note.
- The **Linked mentions** button beside the Markdown control toggles the section in both editor views. Show it by default and remember the preference across notes and app restarts.

## Gaps

- Slash only inserts editor content.
