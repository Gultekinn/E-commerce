import { restoreCart } from "./features/cartSlice";
import { restoreFavorites } from "./features/favoritesSlice";
import type store from "./store";

const KEY = "blingg:shopping:v1";
type State = ReturnType<typeof store.getState>;
type CartItem = State["cart"]["items"][number];
type Favorite = State["favorites"]["items"][number];

function hasProductFields(value: unknown): value is Favorite {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Favorite>;
  return typeof item._id === "string" &&
    typeof item.title === "string" &&
    typeof item.mainimage === "string" &&
    typeof item.price === "number" && Number.isFinite(item.price) && item.price >= 0;
}

function isCartItem(value: unknown): value is CartItem {
  if (!hasProductFields(value)) return false;
  const { quantity, size } = value as Partial<CartItem>;
  return typeof quantity === "number" && Number.isSafeInteger(quantity) && quantity > 0 &&
    (size === undefined || typeof size === "string");
}

export function persistShopping(appStore: typeof store) {
  try {
    const raw = window.localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (Array.isArray(saved?.cart)) appStore.dispatch(restoreCart(saved.cart.filter(isCartItem)));
    if (Array.isArray(saved?.favorites)) appStore.dispatch(restoreFavorites(saved.favorites.filter((item: unknown) => hasProductFields(item) && (item.category === undefined || typeof item.category === "string"))));
  } catch {
    // Store remains usable when storage is unavailable or the saved data is invalid.
  }

  let previous = appStore.getState();
  return appStore.subscribe(() => {
    const next = appStore.getState();
    if (previous.cart.items === next.cart.items && previous.favorites.items === next.favorites.items) return;
    previous = next;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ cart: next.cart.items, favorites: next.favorites.items }));
    } catch {
      // Shopping state remains available for this visit.
    }
  });
}
