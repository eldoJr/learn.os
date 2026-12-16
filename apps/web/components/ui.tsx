"use client";

import { useId } from "react";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./button-class";
import { Icon } from "./icons";

export function Button({
  variant = "contained",
  size = "medium",
  className = "",
  ...props
}: React.ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button {...props} className={buttonClass(variant, size, className)} />;
}

/** Spindle InputLabel + TextField + InvalidMessage. */
export function Field({
  label,
  hint,
  error,
  ...props
}: Omit<React.ComponentProps<"input">, "id"> & { label: string; hint?: string; error?: string }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const describedBy = [hint && hintId, error && errId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-lv2">
      <label htmlFor={id} className="text-sm font-bold leading-snug text-ink-sub">
        {label}
      </label>
      <input {...props} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className="field-input" />
      {hint && !error && (
        <p id={hintId} className="text-xs text-ink-faint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Spindle InlineNotification (caution): 12px radius. */
export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-lv3 rounded-xl bg-danger-soft px-lv5 py-lv4 text-sm text-danger">
      <Icon name="quiz" size={18} className="mt-px" />
      <span className="font-bold">{children}</span>
    </div>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-lv3 text-base font-bold tracking-tight">
      <span aria-hidden className="grid size-6 place-items-center rounded-lg bg-brand text-xs font-bold text-white">
        L
      </span>
      LearnOS
    </span>
  );
}
