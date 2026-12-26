import type { ButtonHTMLAttributes } from "react";

const variants = {
  main: "bg-accent text-white hover:bg-accent-dark",
  outline: "border border-field bg-white text-ink hover:bg-page",
  grey: "bg-page text-ink hover:bg-tab",
  text: "text-soft hover:text-ink",
};

export function buttonClass(variant: keyof typeof variants, className = "") {
  return `inline-flex h-[2.875rem] items-center justify-center rounded-[0.625rem] px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 lg:h-9 lg:text-sm ${variants[variant]} ${className}`;
}

export default function Button({
  variant = "main",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
}) {
  return (
    <button type={type} className={buttonClass(variant, className)} {...props} />
  );
}
