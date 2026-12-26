import Button from "@/components/ui/Button";
import FileButton from "@/components/ui/FileButton";
import Input from "@/components/ui/Input";
import PosterImage from "@/components/ui/PosterImage";
import type { FormProduct } from "@/types";

/** One product on the poster: its photo, name, price and description. */
export default function ProductCard({
  product,
  number,
  onChange,
  onFiles,
  onRemove,
}: {
  product: FormProduct;
  number: number;
  onChange: (values: Partial<FormProduct>) => void;
  onFiles: (files: File[]) => void;
  /** Not there for the only product. */
  onRemove?: () => void;
}) {
  return (
    <li
      aria-label={`Product ${number}`}
      className="animate-rise rounded-[0.875rem] border border-line p-3.5 lg:p-4"
    >
      <div className="mb-2.5 flex h-6 items-center justify-between">
        <h3 className="text-[0.9375rem] font-semibold">Product {number}</h3>
        {onRemove && (
          <button
            type="button"
            aria-label={`Remove product ${number}`}
            onClick={onRemove}
            className="tap text-sm font-medium text-soft hover:text-ink"
          >
            Remove
          </button>
        )}
      </div>
      <div className="grid gap-3.5 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-[1.125rem]">
        <div className="flex flex-col gap-2">
          <PosterImage
            src={product.photo}
            label="Your image"
            className="h-52 w-full rounded-[0.625rem] lg:h-auto lg:flex-1"
          />
          <div className="flex items-center gap-1 [&>button]:flex-1">
            <FileButton accept="image/jpeg,image/png" multiple onFiles={onFiles}>
              {product.photo ? "Replace" : "Add photo"}
            </FileButton>
            {product.photo && (
              <Button variant="text" onClick={() => onChange({ photo: null })}>
                Delete
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <Input
            label="Product name"
            placeholder="ex: Klepon Pandan"
            maxLength={60}
            required
            value={product.name}
            onValue={(name) => onChange({ name })}
          />
          <Input
            label="Price"
            placeholder="ex: Rp 15.000"
            maxLength={40}
            value={product.price}
            onValue={(price) => onChange({ price })}
          />
          <Input
            label="Description"
            placeholder="ex: Soft rice cake with palm sugar"
            maxLength={120}
            value={product.description}
            onValue={(description) => onChange({ description })}
          />
        </div>
      </div>
    </li>
  );
}
