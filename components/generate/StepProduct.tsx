import { useState } from "react";
import Chip from "@/components/ui/Chip";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import Title from "@/components/ui/Title";
import { products, type Product } from "@/data/products";
import type { StepProps } from "@/hooks/usePosterForm";

export default function StepProduct({ choices, change }: StepProps) {
  const product = products.find((p) => p.name === choices.product);
  /** Typing another type. Kept apart, so typing "Tea" doesn't pick that button. */
  const [typing, setTyping] = useState(!product?.types.includes(choices.type));

  /** Keeps the theme when the new product has it too. */
  function pick({ name, types, themes }: Product) {
    const theme = themes.find((t) => t === choices.theme) ?? themes[0] ?? "";
    const hadThemes = choices.theme !== "";
    setTyping(types.length === 0);
    change({
      product: name,
      type: types[0] ?? "",
      theme,
      themeMode: !theme ? "Custom" : hadThemes ? choices.themeMode : "Preset",
    });
  }

  return (
    <>
      <Title
        title="What do you sell?"
        text="Pick the product type so the poster fits it better."
      />
      <div className="grid grid-cols-4 gap-2 lg:gap-3">
        {products.map((item) => {
          const { name, icon } = item;
          const selected = name === choices.product;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                if (!selected) pick(item);
              }}
              className={`flex h-20 flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] text-xs font-medium transition active:scale-[0.97] lg:h-[5.75rem] lg:gap-2.5 lg:text-sm ${
                selected
                  ? "border-accent bg-tint text-accent-dark"
                  : "border-transparent bg-page hover:bg-tab"
              }`}
            >
              <Icon name={icon} />
              {name}
            </button>
          );
        })}
      </div>
      {product && product.types.length > 0 && (
        <div key={product.name} className="animate-rise">
          <h3 className="mb-2 text-sm font-semibold">{product.title}</h3>
          <div className="flex flex-wrap gap-2">
            {product.types.map((name) => (
              <Chip
                key={name}
                selected={!typing && choices.type === name}
                onClick={() => {
                  setTyping(false);
                  change({ type: name });
                }}
              >
                {name}
              </Chip>
            ))}
            <Chip
              selected={typing}
              onClick={() => {
                if (typing) return;
                setTyping(true);
                change({ type: "" });
              }}
            >
              Other
            </Chip>
          </div>
          {typing && (
            <Input
              label={`Other ${product.title.toLowerCase()}`}
              placeholder={`ex: ${product.example}`}
              maxLength={60}
              autoFocus
              value={choices.type}
              onValue={(type) => change({ type })}
              className="mt-3 animate-rise"
            />
          )}
        </div>
      )}
      {product && product.types.length === 0 && (
        <div className="flex animate-rise flex-col gap-3">
          <Input
            label="What is the product?"
            placeholder="ex: Plants"
            maxLength={60}
            value={choices.otherProduct}
            onValue={(otherProduct) => change({ otherProduct })}
          />
          <Input
            label={product.title}
            placeholder={`ex: ${product.example}`}
            maxLength={60}
            value={choices.type}
            onValue={(type) => change({ type })}
          />
        </div>
      )}
    </>
  );
}
