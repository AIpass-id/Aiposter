import { useEffect, useState } from "react";
import { loadImage, watchImages } from "@/lib/images";

/** A picture saved in this browser. null while loading or when it's missing. */
export function useImage(key: string) {
  const [image, setImage] = useState<{ key: string; src: string | null }>();

  useEffect(() => {
    let current = true;
    const load = () =>
      loadImage(key).then((src) => {
        if (!current) return;
        setImage((old) => (old?.key === key && old.src === src ? old : { key, src }));
      });
    load();
    const stop = watchImages(load);
    return () => {
      stop();
      current = false;
    };
  }, [key]);

  return image?.key === key ? image.src : null;
}
