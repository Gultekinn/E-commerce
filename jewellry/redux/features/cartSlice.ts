import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface CartItem {
  _id: string;
  title: string;
  mainimage: string;
  price: number;
  quantity: number;
  size?: string;
}

export function cartLineKey(item: Pick<CartItem, "_id" | "size">) {
  return item.size ? `${item._id}:${item.size}` : item._id;
}

export function cartLineTotal(item: Pick<CartItem, "price" | "quantity">) {
  return Math.round(item.price * 100) * item.quantity / 100;
}

interface CartState {
  items: CartItem[];
  totalAmount: number;
}

const initialState: CartState = { items: [], totalAmount: 0 };

function updateTotal(state: CartState) {
  state.totalAmount = state.items.reduce((cents, item) => cents + Math.round(item.price * 100) * item.quantity, 0) / 100;
}

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    restoreCart(state, action: PayloadAction<CartItem[]>) {
      state.items = action.payload;
      updateTotal(state);
    },
    addToCart(state, action: PayloadAction<Omit<CartItem, "quantity"> & { quantity?: number }>) {
      const { quantity = 1, ...product } = action.payload;
      if (!Number.isSafeInteger(quantity) || quantity < 1) return;
      const existing = state.items.find(item => cartLineKey(item) === cartLineKey(product));
      if (existing) existing.quantity += quantity;
      else state.items.push({ ...product, quantity });
      updateTotal(state);
    },
    removeFromCart(state, action: PayloadAction<string>) {
      state.items = state.items.filter(item => cartLineKey(item) !== action.payload);
      updateTotal(state);
    },
    increaseQuantity(state, action: PayloadAction<string>) {
      const item = state.items.find(item => cartLineKey(item) === action.payload);
      if (item) item.quantity += 1;
      updateTotal(state);
    },
    decreaseQuantity(state, action: PayloadAction<string>) {
      const index = state.items.findIndex(item => cartLineKey(item) === action.payload);
      if (index === -1) return;
      if (state.items[index].quantity > 1) state.items[index].quantity -= 1;
      else state.items.splice(index, 1);
      updateTotal(state);
    },
  },
});

export const { restoreCart, addToCart, removeFromCart, increaseQuantity, decreaseQuantity } = cartSlice.actions;
export default cartSlice.reducer;
