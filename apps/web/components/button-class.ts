/** Spindle Button: bold pill, 48 / 40 / 32px min-height. Usable on <button> and <Link>. */
export type ButtonVariant = "contained" | "outlined" | "lighted" | "neutral" | "danger";
export type ButtonSize = "large" | "medium" | "small";

const VARIANT: Record<ButtonVariant, string> = {
  contained: "bg-accent text-white hover:bg-accent-hover active:bg-accent-hover",
  outlined: "border border-accent text-accent-text hover:bg-accent-soft",
  lighted: "bg-accent-soft text-accent-text hover:bg-accent-soft-hover",
  neutral: "bg-tint-2 text-ink-sub hover:bg-[var(--color-hover-neutral-button)]",
  danger: "border border-danger text-danger hover:bg-danger-soft",
};

const SIZE: Record<ButtonSize, string> = {
  large: "min-h-12 px-4 py-2 text-base",
  medium: "min-h-10 px-4 py-2 text-sm",
  small: "min-h-8 px-2.5 py-1.5 text-[0.8125rem]",
};

export function buttonClass(variant: ButtonVariant = "contained", size: ButtonSize = "medium", extra = "") {
  return `inline-flex items-center justify-center gap-lv2 whitespace-nowrap rounded-full font-bold leading-[1.3] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-30 ${SIZE[size]} ${VARIANT[variant]} ${extra}`.trim();
}
