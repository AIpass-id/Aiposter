import type { Metadata } from "next";
import Board from "@/components/layout/Board";
import Title from "@/components/ui/Title";

export const metadata: Metadata = { title: "Help" };

export default function HelpPage() {
  return (
    <Board className="px-4 py-5 lg:p-9">
      <Title title="Help" text="This page is coming soon." />
    </Board>
  );
}
