"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import {
  readOrgHistory,
  readRepoHistory,
  visibleHistory,
} from "@/lib/workspace/inputHistory";
import { TextInput } from "./TextInput";
import styles from "./HistoryInput.module.css";

type HistoryInputProps = {
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onPick: (value: string) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  disabled?: boolean;
  historyKind: "org" | "repo";
  "aria-label"?: string;
};

function loadHistory(kind: "org" | "repo"): string[] {
  return kind === "org" ? readOrgHistory() : readRepoHistory();
}

export function HistoryInput({
  value,
  onChange,
  onPick,
  onKeyDown,
  placeholder,
  disabled,
  historyKind,
  "aria-label": ariaLabel,
}: HistoryInputProps) {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [filterActive, setFilterActive] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const matches = visibleHistory(history, value, filterActive);
  const showList = open && !disabled && matches.length > 0;

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  function openList() {
    if (disabled) return;
    setHistory(loadHistory(historyKind));
    setActiveIndex(-1);
    setFilterActive(false);
    setOpen(true);
  }

  function handleClick() {
    if (!open) openList();
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setFilterActive(true);
    if (!open && !disabled) {
      setHistory(loadHistory(historyKind));
      setOpen(true);
    }
    onChange(event);
  }

  function pick(item: string) {
    onPick(item);
    setOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      if (matches.length === 0) return;
      setActiveIndex((index) => (index + 1) % matches.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open || matches.length === 0) return;
      setActiveIndex((index) =>
        index <= 0 ? matches.length - 1 : index - 1,
      );
      return;
    }
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        setOpen(false);
        setActiveIndex(-1);
      }
      return;
    }
    if (event.key === "Enter" && open && activeIndex >= 0 && matches[activeIndex]) {
      event.preventDefault();
      pick(matches[activeIndex]);
      return;
    }
    onKeyDown?.(event);
  }

  const activeId =
    showList && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined;

  return (
    <div className={styles.root} ref={rootRef}>
      <TextInput
        value={value}
        onChange={handleChange}
        onFocus={openList}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        role="combobox"
      />
      {showList ? (
        <ul className={styles.list} id={listId} role="listbox">
          {matches.map((item, index) => (
            <li key={item} role="presentation">
              <button
                type="button"
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className={`${styles.option}${
                  index === activeIndex ? ` ${styles.optionActive}` : ""
                }`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(item)}
              >
                {item}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
