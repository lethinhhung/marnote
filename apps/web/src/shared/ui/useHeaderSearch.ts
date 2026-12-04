import { useCallback, useEffect, useRef, useState } from "react";

export function useHeaderSearch(onToggleExplorer: () => void) {
  const [searchOpen, setSearchOpen] = useState(false);
  const searchReturnFocus = useRef<HTMLElement | null>(null);
  const openSearch = useCallback(() => {
    if (!searchOpen) searchReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSearchOpen(true);
  }, [searchOpen]);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    requestAnimationFrame(() => {
      const target = searchReturnFocus.current;
      if (target?.isConnected) target.focus();
      searchReturnFocus.current = null;
    });
  }, []);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "b") {
        event.preventDefault();
        onToggleExplorer();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
      if (event.key === "Escape" && searchOpen) closeSearch();
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [onToggleExplorer, openSearch, closeSearch]);

  return { searchOpen, openSearch, closeSearch };
}
