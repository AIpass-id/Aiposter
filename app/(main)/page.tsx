import type { Metadata } from "next";
import PosterForm from "@/components/generate/PosterForm";

export const metadata: Metadata = { title: "Generate" };

export default function GeneratePage() {
  return <PosterForm />;
}
