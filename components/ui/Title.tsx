export default function Title({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="text-[1.375rem] leading-tight font-bold lg:text-[1.665rem]">
        {title}
      </h2>
      <p className="mt-1 text-sm text-soft">{text}</p>
    </div>
  );
}
