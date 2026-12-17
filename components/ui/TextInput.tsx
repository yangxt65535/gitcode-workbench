"use client";

import type {
  ChangeEvent,
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
} from "react";
import styles from "./TextInput.module.css";

type TextInputProps = {
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void;
  onFocus?: (e: FocusEvent<HTMLInputElement>) => void;
  onClick?: (e: MouseEvent<HTMLInputElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  type?: "text" | "password";
  autoComplete?: string;
  disabled?: boolean;
  role?: string;
  "aria-label"?: string;
  "aria-expanded"?: boolean;
  "aria-controls"?: string;
  "aria-autocomplete"?: "none" | "inline" | "list" | "both";
  "aria-activedescendant"?: string;
};

export function TextInput({
  value,
  onChange,
  placeholder,
  onBlur,
  onFocus,
  onClick,
  onKeyDown,
  type = "text",
  autoComplete,
  disabled,
  role,
  "aria-label": ariaLabel,
  "aria-expanded": ariaExpanded,
  "aria-controls": ariaControls,
  "aria-autocomplete": ariaAutocomplete,
  "aria-activedescendant": ariaActivedescendant,
}: TextInputProps) {
  return (
    <input
      type={type}
      className={styles.input}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      onBlur={onBlur}
      onFocus={onFocus}
      onClick={onClick}
      onKeyDown={onKeyDown}
      autoComplete={autoComplete}
      disabled={disabled}
      role={role}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-autocomplete={ariaAutocomplete}
      aria-activedescendant={ariaActivedescendant}
    />
  );
}
