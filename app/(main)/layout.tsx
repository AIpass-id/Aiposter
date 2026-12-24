import { Suspense } from "react";
import Header from "@/components/layout/Header";
import Hero from "@/components/layout/Hero";
import Tabs from "@/components/layout/Tabs";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative isolate flex flex-1 flex-col">
      <Hero />
      <div className="flex flex-1 flex-col lg:mx-auto lg:w-[92vw] lg:pb-8">
        <Suspense>
          <Header />
          <Tabs />
        </Suspense>
        {children}
      </div>
    </div>
  );
}
