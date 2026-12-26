"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Title from "@/components/ui/Title";
import type { StepProps } from "@/hooks/usePosterForm";
import { checkImage } from "@/lib/file";
import { maxProducts, newProduct } from "@/lib/products";
import type { FormProduct } from "@/types";
import PosterText from "./PosterText";
import ProductCard from "./ProductCard";

const tooMany = `One poster can show up to ${maxProducts} products.`;

export default function StepImage({ choices, change }: StepProps) {
  const [error, setError] = useState<string | null>(null);
  const { products } = choices;

  function edit(id: string, values: Partial<FormProduct>) {
    change({
      products: products.map((p) => (p.id === id ? { ...p, ...values } : p)),
    });
  }

  /** The first photo is for this product, the others fill or add products. */
  function addPhotos(id: string, files: File[]) {
    const next = [...products];
    let problem: string | null = null;
    let place = next.findIndex((p) => p.id === id);
    for (const file of files) {
      const wrong = checkImage(file, ["image/jpeg", "image/png"], "JPG or PNG");
      if (wrong) {
        problem = wrong;
        continue;
      }
      if (place === -1) {
        if (next.length === maxProducts) {
          problem = tooMany;
          break;
        }
        place = next.push(newProduct()) - 1;
      }
      next[place] = { ...next[place], photo: URL.createObjectURL(file) };
      place = next.findIndex((p) => !p.photo);
    }
    setError(problem);
    change({ products: next });
  }

  return (
    <>
      <Title
        title="Add your products"
        text="Use bright photos. More photos of one product? Give them the same name."
      />
      <ul className="flex flex-col gap-3">
        {products.map((product, i) => (
          <ProductCard
            key={product.id}
            product={product}
            number={i + 1}
            onChange={(values) => edit(product.id, values)}
            onFiles={(files) => addPhotos(product.id, files)}
            onRemove={
              products.length > 1
                ? () => {
                    setError(null);
                    change({ products: products.filter((p) => p !== product) });
                  }
                : undefined
            }
          />
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {products.length < maxProducts && (
          <Button
            variant="grey"
            onClick={() => change({ products: [...products, newProduct()] })}
          >
            + More Product
          </Button>
        )}
        <p className="text-[0.8125rem] text-soft lg:ml-auto">
          Up to {maxProducts} products. JPG or PNG, up to 5 MB each
        </p>
      </div>
      <p role="alert" className="text-sm text-accent-dark empty:hidden">
        {error}
      </p>
      <PosterText choices={choices} change={change} />
    </>
  );
}
