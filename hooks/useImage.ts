import { useEffect, useState } from "react";
import { loadImage } from "@/lib/images";

/** A picture saved in this browser. null while loading or when it's missing. */
export function useImage(key: string) {
  const [image, setImage] = useState<{ key: string; src: string | null }>();

  useEffect(() => {
    let current = true;
    loadImage(key).then((src) => {
      if (current) setImage({ key, src });
    });
    return () => {
      current = false;
    };
  }, [key]);

  return image?.key === key ? image.src : null;
}
