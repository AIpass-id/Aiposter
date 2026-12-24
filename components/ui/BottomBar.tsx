/** Buttons at the bottom. On mobile they stay on screen while scrolling. */
export default function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-auto flex justify-between gap-2.5 border-line bg-white max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-lg:border-t max-lg:px-4 max-lg:pt-3 max-lg:pb-5">
      {children}
    </div>
  );
}
