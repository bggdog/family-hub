import {
  Fuel,
  Popcorn,
  ShoppingBag,
  ShoppingCart,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/lib/budget/categories";

type CategoryMeta = {
  icon: LucideIcon;
  /** One short word that fits under an icon on a phone. */
  short: string;
  /** Token-backed accent, used for the icon chip and the meter fill. */
  color: string;
  /** Same hue at low opacity for the chip background. */
  tint: string;
};

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  GROCERIES: {
    short: "Food",
    icon: ShoppingCart,
    color: "text-cat-groceries",
    tint: "bg-cat-groceries/12",
  },
  DINING: {
    short: "Dining",
    icon: UtensilsCrossed,
    color: "text-cat-dining",
    tint: "bg-cat-dining/12",
  },
  GASOLINE: {
    short: "Gas",
    icon: Fuel,
    color: "text-cat-gasoline",
    tint: "bg-cat-gasoline/12",
  },
  PERSONAL: {
    short: "Personal",
    icon: ShoppingBag,
    color: "text-cat-personal",
    tint: "bg-cat-personal/12",
  },
  ENTERTAINMENT: {
    short: "Fun",
    icon: Popcorn,
    color: "text-cat-entertainment",
    tint: "bg-cat-entertainment/12",
  },
};
