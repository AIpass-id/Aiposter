/** The white card that holds each page. */
export default function Board({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <main
      className={`relative flex flex-1 flex-col rounded-t-2xl *:animate-fade bg-white lg:min-h-[39.375rem] lg:flex-none lg:rounded-3xl ${className}`}
    >
      {children}
    </main>
  );
}
