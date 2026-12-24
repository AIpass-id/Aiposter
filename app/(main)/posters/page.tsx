import type { Metadata } from "next";
import Posters from "@/components/posters/Posters";

export const metadata: Metadata = { title: "My posters" };

export default function PostersPage() {
  return <Posters />;
}
