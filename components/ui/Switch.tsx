export default function Switch<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-xl bg-page p-1"
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={`h-9 rounded-lg px-4 text-sm font-medium transition lg:h-7 ${
            option === value ? "bg-white text-ink shadow-sm" : "text-soft"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
