import type { InputHTMLAttributes, ReactNode } from "react";

const base =
  "w-full border px-3.5 text-base text-ink placeholder:text-soft focus:border-accent focus:outline-none lg:text-sm";
const box = `${base} rounded-xl border-field bg-white lg:rounded-[0.625rem]`;
/** With an icon: a taller grey box that turns white while typing. */
const iconBox = `${base} h-[3.25rem] rounded-[0.875rem] border-transparent bg-page pl-11 focus:bg-white lg:h-12`;
/** The same grey box, but small. */
const quietBox = `${base} h-12 rounded-[0.625rem] border-transparent bg-page focus:bg-white lg:h-10`;

type Props = {
  label: string;
  value: string;
  onValue: (value: string) => void;
  icon?: ReactNode;
  end?: ReactNode;
  /** A gray label and a small gray box, for small places like the account dropdown. */
  quiet?: boolean;
  /** Number of lines. More than 1 makes a big text box. */
  rows?: number;
  className?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">;

export default function Input({
  label,
  value,
  onValue,
  icon,
  end,
  quiet = false,
  rows = 1,
  className = "",
  ...props
}: Props) {
  if (rows > 1) {
    return (
      <label className={`block ${className}`}>
        <span className="mb-1.5 block text-sm font-semibold">{label}</span>
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          placeholder={props.placeholder}
          required={props.required}
          maxLength={props.maxLength}
          className={`${box} block resize-none py-2.5`}
        />
      </label>
    );
  }
  let style = icon ? iconBox : `${box} h-12 lg:h-9`;
  if (quiet) style = `${quietBox} ${icon ? "pl-10" : ""}`;

  return (
    <div className={className}>
      <label className="block">
        <span
          className={`block text-sm ${quiet ? "mb-1 text-soft" : "mb-1.5 font-semibold"}`}
        >
          {label}
        </span>
        <span className="relative block">
          {icon && (
            <span className="absolute inset-y-0 left-3.5 flex items-center text-soft">
              {icon}
            </span>
          )}
          <input
            value={value}
            onChange={(e) => onValue(e.target.value)}
            className={`${style} ${end ? "pr-11" : ""}`}
            {...props}
          />
          {end && (
            <span className="absolute inset-y-0 right-3.5 flex items-center">
              {end}
            </span>
          )}
        </span>
      </label>
    </div>
  );
}
