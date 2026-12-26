/** A turning circle: something is being made. */
export default function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-spin rounded-full border-tint border-t-accent ${className}`}
    />
  );
}
