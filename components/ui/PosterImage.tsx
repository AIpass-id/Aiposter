import Image from "next/image";

/** Shows a picture, or a grey box with a label while there is none. */
export default function PosterImage({
  src,
  label,
  empty = label,
  className = "",
}: {
  src: string | null;
  label?: string;
  /** Shown instead of the label while there is no picture. */
  empty?: string;
  className?: string;
}) {
  return (
    <span
      className={`relative flex items-center justify-center overflow-hidden bg-placeholder text-xs font-medium ${className}`}
    >
      {src ? (
        <Image
          key={src}
          src={src}
          alt={label ?? ""}
          fill
          unoptimized
          className="animate-fade object-cover"
        />
      ) : (
        empty
      )}
    </span>
  );
}
