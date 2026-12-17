import type { DiscountType } from "./pricing";
import { dateToStoreLocal } from "./time";

export type ItemState = { productId: number; original: string; promo: string };

export type PromotionFormInitial = {
  title: string;
  reason: string;
  reasonOther: string;
  showReason: boolean;
  discountType: DiscountType;
  percent: string;
  conditions: string;
  startsLocal: string;
  endsLocal: string;
  items: ItemState[];
};

export function emptyPromotion(): PromotionFormInitial {
  const now = new Date();
  const start = dateToStoreLocal(now).slice(0, 11) + "09:00";
  const end = new Date(now.getTime() + 14 * 86400_000);
  return {
    title: "",
    reason: "troca_colecao",
    reasonOther: "",
    showReason: false,
    discountType: "percent",
    percent: "",
    conditions: "",
    startsLocal: start,
    endsLocal: dateToStoreLocal(end).slice(0, 11) + "18:30",
    items: [],
  };
}

