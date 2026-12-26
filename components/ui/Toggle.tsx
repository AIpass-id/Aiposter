export default function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 text-[0.9375rem] font-semibold lg:w-auto lg:flex-row-reverse lg:text-sm"
    >
      {label}
      <span
        className={`flex h-8 w-14 rounded-full p-[3px] transition-colors ${
          checked ? "bg-accent" : "bg-field"
        }`}
      >
        <span
          className={`aspect-square h-full rounded-full bg-white transition-transform duration-200 ${
            checked ? "translate-x-6" : ""
          }`}
        />
      </span>
    </button>
  );
}
