import type { Metadata } from "next";
import { Suspense } from "react";
import Posters from "@/components/posters/Posters";

export const metadata: Metadata = { title: "Poster history" };

type Params = { params: Promise<{ id: string }> };

async function Content({ params }: Params) {
  return <Posters id={(await params).id} />;
}

export default function PosterPage({ params }: Params) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}
