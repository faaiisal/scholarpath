"use client"

import { useState } from "react"

type PasswordInputProps = {
  id: string
  name: string
  /** Autocomplete hint, e.g. "current-password" or "new-password". */
  autoComplete?: string
  placeholder?: string
  /** Classes for the <input>: layout, colors and focus ring. */
  inputClassName: string
  /** Classes for the leading Material Symbols glyph: position, size, color. */
  iconClassName?: string
  /** Glyph name for the leading icon. Defaults to a padlock. */
  icon?: string
  /** Classes for the show/hide <button>: position, size, color. */
  toggleClassName?: string
  /** Classes for the toggle glyph. */
  toggleIconClassName?: string
  value?: string
  onChange?: (value: string) => void
}

// Client-only password field: leading icon + input + show/hide toggle.
// The `visible` state lives here so the surrounding pages stay Server Components.
// Styling is unopinionated: the caller passes the same class strings the design
// already uses, so the surrounding layout is unchanged.
export function PasswordInput({
  id,
  name,
  autoComplete,
  placeholder,
  inputClassName,
  iconClassName = "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-[#5f5e5e]",
  icon = "lock",
  toggleClassName = "absolute right-3 top-1/2 -translate-y-1/2 text-[#5f5e5e] transition-colors hover:text-on-surface",
  toggleIconClassName = "text-[18px]",
  value,
  onChange,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <>
      <span className={`material-symbols-outlined ${iconClassName}`} aria-hidden="true">
        {icon}
      </span>
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={inputClassName}
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className={toggleClassName}
      >
        <span className={`material-symbols-outlined ${toggleIconClassName}`} aria-hidden="true">
          {visible ? "visibility_off" : "visibility"}
        </span>
      </button>
    </>
  )
}
