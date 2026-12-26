import type { SizeChoice } from "@/data/sizes";

export type Note = {
  id: string;
  title: string;
  caption: string;
  createdAt: number;
};

/** One "Generate" click. Its pictures are in the browser: see lib/images.ts. */
export type Version = {
  id: string;
  name: string;
  note: string;
  createdAt: string;
  imageCount: number;
  /** Of the finished pictures, such as "1080 x 1920". */
  size: string;
};

export type Poster = {
  id: string;
  name: string;
  product: string;
  type: string;
  event: string;
  theme: string;
  updatedAt: string;
  /** Newest first. */
  versions: Version[];
};

export type Account = {
  /** Empty for accounts from before the register form asked for it. */
  name: string;
  email: string;
  plan: "free" | "premium" | "expired";
  /** When premium ends or ended. */
  endsAt: string | null;
  /** Can open the admin panel. */
  admin: boolean;
};

export type AdminUser = {
  id: string;
  email: string;
  joinedAt: string;
  endsAt: string | null;
  /** Posters made: in the last 24 hours, and ever. */
  today: number;
  total: number;
};

export type PremiumKey = {
  key: string;
  days: number;
  createdAt: string;
  usedAt: string | null;
  usedBy: string | null;
};

export type AdminOverview = { users: AdminUser[]; keys: PremiumKey[] };

export type LogoPosition =
  | "Top left"
  | "Top right"
  | "Bottom left"
  | "Bottom right";

/** One product on the poster. */
export type SavedProduct = { name: string; price: string; description: string };

export type FormProduct = SavedProduct & {
  id: string;
  /** Link to a file in this browser. */
  photo: string | null;
};

/** The choices that are sent to the server and saved with each version. */
export type SavedChoices = SizeChoice & {
  /** In the same order as the photos. */
  products: SavedProduct[];
  product: string;
  /** What the product is, when "product" is "Other". */
  otherProduct: string;
  /** One from data/products.ts, or typed. */
  type: string;
  /** Shown as "Theme". One from data/events.ts, or typed. */
  event: string;
  /** Shown as "Style", like "theme". */
  themeMode: "Preset" | "Custom";
  theme: string;
  scene: string;
  headline: string;
  tagline: string;
  buttonText: string;
  showLogo: boolean;
  logoPosition: LogoPosition;
  logoOpacity: number;
  count: 1 | 4;
};

export type PosterChoices = Omit<SavedChoices, "products"> & {
  products: FormProduct[];
  /** Link to a file in this browser. */
  logo: string | null;
  noteTitle: string | null;
};
