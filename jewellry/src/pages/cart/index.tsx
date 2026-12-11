import { API_URL } from "@/lib/api";
import React, { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import Link from "next/link";
import { Trash, Plus, Minus } from "lucide-react";
import { cartLineKey, cartLineTotal, removeFromCart, increaseQuantity, decreaseQuantity } from "../../../redux/features/cartSlice";
import toast from "react-hot-toast";
import type store from "../../../redux/store";

const Cart = () => {
  const dispatch = useDispatch();
  const { items: cart, totalAmount } = useSelector((state: ReturnType<typeof store.getState>) => state.cart);
  const router = useRouter();

  const submitting = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleRemoveFromCart = (productId: string) => {
    dispatch(removeFromCart(productId));
  };

  const handleIncreaseQuantity = (productId: string) => {
    dispatch(increaseQuantity(productId));
  };

  const handleDecreaseQuantity = (productId: string) => {
    dispatch(decreaseQuantity(productId));
  };

  const handleCheckout = async () => {
    if (submitting.current || !cart.length) return;
    submitting.current = true;
    setIsSubmitting(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/orders/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cart: cart.map(({ _id, quantity, size }) => ({ _id, quantity, size })) }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Couldn’t place your demo order.");
        return;
      }
      for (const item of cart) dispatch(removeFromCart(cartLineKey(item)));
      toast.success("Demo order placed.");
      void router.push(`/thank-you/${data.orderId}`);
    } catch {
      setError("Couldn’t place your demo order. Please try again.");
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 mt-24 flex flex-col md:flex-row gap-8">
      <div className="flex-1">
        <h1 className="text-3xl font-bold mb-6">Your Basket</h1>
        {cart.length === 0 ? (
          <p className="text-gray-500">No items in your cart!</p>
        ) : (
          <div className="space-y-6">
            {cart.map(product => (
              <div key={cartLineKey(product)} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3 sm:flex sm:p-4">
                <Link href={`/details/${product._id}`}>
                  <img
                    src={`${API_URL}/public/${product.mainimage}`}
                    alt={product.title}
                    className="w-20 h-20 object-cover rounded-md cursor-pointer"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <h2 className="break-words !text-base !leading-snug">{product.title.trim()}</h2>
                  {product.size && <p className="text-sm text-gray-600">Size: {product.size}</p>}
                  <p className="text-gray-500">${cartLineTotal(product).toFixed(2)}</p>
                </div>
                <div className="col-span-2 row-start-2 flex items-center gap-2 sm:order-none">
                  <button type="button" aria-label={`Decrease quantity for ${product.title.trim()}${product.size ? ", size " + product.size : ""}`} disabled={isSubmitting} onClick={() => handleDecreaseQuantity(cartLineKey(product))} className="p-2 bg-gray-200 rounded-full hover:bg-gray-300">
                    <Minus size={16} />
                  </button>
                  <span className="px-4 py-1 border rounded-md">{product.quantity}</span>
                  <button type="button" aria-label={`Increase quantity for ${product.title.trim()}${product.size ? ", size " + product.size : ""}`} disabled={isSubmitting} onClick={() => handleIncreaseQuantity(cartLineKey(product))} className="p-2 bg-gray-200 rounded-full hover:bg-gray-300">
                    <Plus size={16} />
                  </button>
                </div>
                <button type="button" aria-label={`Remove ${product.title.trim()}${product.size ? ", size " + product.size : ""}`} disabled={isSubmitting} onClick={() => handleRemoveFromCart(cartLineKey(product))} className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600">
                  <Trash size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {cart.length > 0 && (
        <div className="w-full md:w-1/3 p-6 border rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
          <p role="status" className="text-gray-700">Total: <span className="font-bold">${totalAmount.toFixed(2)}</span></p>
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
          <p className="mt-3 text-sm text-gray-600">Demo checkout. No payment is collected.</p>
          <button type="button" onClick={handleCheckout} disabled={isSubmitting}
            className="mt-5 min-h-11 w-full rounded bg-[#70232d] px-3 font-medium text-white disabled:opacity-60">
            {isSubmitting ? "Placing order…" : "Place demo order"}
          </button>
        </div>
      )}
    </div>
  );
};

export default Cart;
