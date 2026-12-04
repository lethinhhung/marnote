import { useSyncExternalStore } from "react";

const key = "marnote-show-linked-mentions";
const changeEvent = "marnote-linked-mentions-change";

function isVisible() {
  return localStorage.getItem(key) !== "false";
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, onChange);
  };
}

export function useLinkedMentionsVisible() {
  return useSyncExternalStore(subscribe, isVisible);
}

export function toggleLinkedMentions() {
  localStorage.setItem(key, String(!isVisible()));
  window.dispatchEvent(new Event(changeEvent));
}
