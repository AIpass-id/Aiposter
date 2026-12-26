export default function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`h-10 shrink-0 rounded-[0.625rem] border-[1.5px] px-3.5 text-sm font-medium whitespace-nowrap transition active:scale-[0.97] lg:h-9 ${
        selected
          ? "border-accent bg-tint text-accent-dark"
          : "border-transparent bg-page hover:bg-tab"
      }`}
    >
      {children}
    </button>
  );
}
