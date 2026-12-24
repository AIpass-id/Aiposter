import type { IconName } from "@/components/ui/Icon";
import type { ThemeName } from "@/data/themes";

export type Product = {
  name: string;
  icon: IconName;
  title: string;
  types: string[];
  /** The preset themes to pick from. Without any, people describe their own. */
  themes: ThemeName[];
};

/** What people sell, with the choices below each one. */
export const products: Product[] = [
  {
    name: "Food",
    icon: "food",
    title: "Type of food",
    types: ["Kue Basah", "Kue Kering", "Bread", "Tart & Cake", "Meals", "Snack", "Dessert"],
    themes: ["Sweet", "Minimal", "Homemade", "Restaurant", "Spicy", "Bakery"],
  },
  {
    name: "Drinks",
    icon: "drink",
    title: "Type of drink",
    types: ["Coffee", "Tea", "Juice", "Milk Drinks", "Jamu", "Bottled Drinks"],
    themes: ["Modern", "Minimal", "Big Sale", "Tropical", "70s Café", "Stylish"],
  },
  {
    name: "Clothes",
    icon: "clothes",
    title: "Type of clothes",
    types: ["Tops", "Bottoms", "Dresses", "Hijab", "Shoes", "Bags"],
    themes: ["Stylish", "Trends", "Monochrome", "Magazine", "Street", "Batik"],
  },
  {
    name: "Beauty",
    icon: "beauty",
    title: "Type of beauty product",
    types: ["Skincare", "Makeup", "Hair Care", "Body Care", "Perfume"],
    themes: ["Gems", "Minimal", "Artist", "Pastel", "Botanical", "Luxury Gold"],
  },
  {
    name: "Electronics",
    icon: "electronics",
    title: "Type of electronics",
    types: ["Phones", "Computers", "Audio", "Accessories", "Home Appliances"],
    themes: ["Modern", "Minimal", "Big Sale", "Neon", "Sci-Fi", "Circuits"],
  },
  {
    name: "Crafts",
    icon: "crafts",
    title: "Type of craft",
    types: ["Souvenirs", "Home Decor", "Jewelry", "Woven", "Ceramics"],
    themes: ["Woodwork", "Minimal", "Gallery", "Travel", "Paper Cut", "Botanical"],
  },
  {
    name: "Services",
    icon: "services",
    title: "Type of service",
    types: ["Laundry", "Salon", "Repair", "Cleaning", "Courses", "Photography"],
    themes: ["Hospital", "Detective", "Therapy", "Cartoon", "Comic", "Monochrome"],
  },
  {
    name: "Other",
    icon: "other",
    title: "Type of product",
    types: ["Plants", "Toys", "Books", "Stationery", "Pet Supplies", "Something Else"],
    themes: [],
  },
];
