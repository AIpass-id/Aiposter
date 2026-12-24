import type { Metadata } from "next";
import Board from "@/components/layout/Board";
import NoteForm from "@/components/note/NoteForm";
import NoteList from "@/components/note/NoteList";

export const metadata: Metadata = { title: "Note" };

export default function NotePage() {
  return (
    <Board className="max-lg:gap-6 max-lg:px-4 max-lg:pt-[1.125rem] max-lg:pb-6 lg:grid lg:grid-cols-2">
      <div className="lg:px-9 lg:py-9">
        <NoteForm />
      </div>
      <div className="border-line lg:border-l lg:px-9 lg:py-9">
        <NoteList />
      </div>
    </Board>
  );
}
