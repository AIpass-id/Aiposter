import { useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Input from "@/components/ui/Input";
import { maxWish } from "@/lib/edit";

/** Asks the AI to change the selected poster. Free accounts see it locked. */
export default function EditBar({
  premium,
  busy,
  message,
  onEdit,
}: {
  premium: boolean;
  busy: boolean;
  message: string;
  /** Returns true when the poster was changed. */
  onEdit: (wish: string) => Promise<boolean>;
}) {
  const [wish, setWish] = useState("");

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onEdit(wish)) setWish("");
      }}
    >
      <div className="flex items-end gap-2">
        <Input
          label="Edit this poster"
          placeholder={premium ? "ex: Make the headline bigger" : "Premium only"}
          maxLength={maxWish}
          disabled={!premium || busy}
          value={wish}
          onValue={setWish}
          end={premium ? undefined : <Icon name="lock" className="size-4 text-soft" />}
          className={`min-w-0 flex-1 ${premium ? "" : "opacity-60"}`}
        />
        <Button
          type="submit"
          disabled={!premium || busy || !wish.trim()}
          className="h-12"
        >
          Edit
        </Button>
      </div>
      <p role="status" className="mt-2 text-sm text-accent-dark empty:hidden">
        {busy && message ? <span className="animate-pulse">{message}</span> : message}
      </p>
    </form>
  );
}
