import Head from "next/head";
import { API_URL } from "@/lib/api";
import { useCustomer } from "@/lib/customerAuth";
import React, { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import Link from "next/link";
import { ArrowLeft, Minus, Plus, ReceiptText, ShoppingBag, Trash2 } from "lucide-react";
import { cartLineKey, cartLineTotal, removeFromCart, increaseQuantity, decreaseQuantity } from "../../../redux/features/cartSlice";
import toast from "react-hot-toast";
import type store from "../../../redux/store";

const Cart = () => {
  const dispatch = useDispatch();
  const { items: cart, totalAmount } = useSelector((state: ReturnType<typeof store.getState>) => state.cart);
  const router = useRouter();
  const customer = useCustomer();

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
    if (submitting.current || !cart.length || !customer.ready || !customer.signedIn) return;
    submitting.current = true;
    setIsSubmitting(true);
    setError("");
    try {
      const token = await customer.getToken();
      if (!token) {
        setError("Sign in again before placing this order.");
        return;
      }
      const response = await fetch(`${API_URL}/orders/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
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

  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const itemCount = cart.reduce((count, item) => count + item.quantity, 0);
  const checkout = "flex min-h-12 w-full items-center justify-center rounded-lg bg-[#70232d] px-4 font-semibold text-white hover:bg-[#59202a] disabled:opacity-60";
  const quantityButton = "grid h-11 w-11 place-items-center text-[#70232d] hover:bg-[#f4ebe3] disabled:opacity-40";

  return (
    <section className="min-h-[70vh] bg-[#f9f4ee] px-4 pb-16 pt-28 text-[#301a1b] sm:px-8 md:pt-32">
      <Head><title>Shopping Bag | BLINGG</title></Head>
      <div className="mx-auto max-w-6xl">
        <Link href="/#collections" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#70232d] hover:underline">
          <ArrowLeft size={17} aria-hidden="true" /> Continue shopping
        </Link>
        <header className="mt-3 flex flex-wrap items-end justify-between gap-3 border-b border-[#e8d8cf] pb-5">
          <h1 className="font-serif !text-4xl sm:!text-5xl">Shopping Bag</h1>
          <p className="text-sm text-[#665450]">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
        </header>

        {cart.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#e8d8cf] bg-[#fffdf9] px-5 py-14 text-center">
            <ShoppingBag size={28} aria-hidden="true" className="mx-auto mb-3 text-[#70232d]" />
            <h2 className="font-serif !text-2xl">Your bag is empty</h2>
            <Link href="/#collections" className="mt-4 inline-block font-medium text-[#70232d] underline underline-offset-4">Explore the collection</Link>
          </div>
        ) : (
          <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-7">
            <ul aria-label="Products in your bag" className="divide-y divide-[#e8d8cf] rounded-2xl border border-[#e8d8cf] bg-[#fffdf9] px-3.5 sm:px-6">
              {cart.map(product => {
                const key = cartLineKey(product);
                const title = product.title.trim();
                const label = title + (product.size ? ", size " + product.size : "");
                return (
                  <li key={key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 py-4 sm:gap-x-5 sm:py-5">
                    <Link href={`/details/${encodeURIComponent(product._id)}`} aria-label={title}
                      className="row-span-2 grid h-16 w-16 place-items-center overflow-hidden rounded-lg bg-[#f4ebe3] text-[#70232d] sm:h-24 sm:w-24">
                      {product.mainimage ? <img src={`${API_URL}/public/${encodeURIComponent(product.mainimage)}`} alt=""
                        className="h-full w-full object-cover" /> : <ShoppingBag size={22} aria-hidden="true" />}
                    </Link>
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/details/${encodeURIComponent(product._id)}`} className="break-words font-semibold hover:text-[#70232d] hover:underline">{title}</Link>
                        {product.size && <p className="mt-1 text-sm text-[#665450]">Size {product.size}</p>}
                      </div>
                      <button type="button" aria-label={`Remove ${label}`} disabled={isSubmitting}
                        onClick={() => handleRemoveFromCart(key)} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[#70232d] hover:bg-[#f4ebe3]">
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="col-start-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-[#e8d8cf]">
                        <button type="button" aria-label={`Decrease quantity for ${label}`} disabled={isSubmitting || product.quantity === 1}
                          onClick={() => handleDecreaseQuantity(key)} className={quantityButton}><Minus size={15} aria-hidden="true" /></button>
                        <span className="min-w-5 text-center text-sm tabular-nums">{product.quantity}</span>
                        <button type="button" aria-label={`Increase quantity for ${label}`} disabled={isSubmitting}
                          onClick={() => handleIncreaseQuantity(key)} className={quantityButton}><Plus size={15} aria-hidden="true" /></button>
                      </div>
                      <p className="font-semibold tabular-nums">{money.format(cartLineTotal(product))}</p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside aria-labelledby="bag-summary" className="overflow-hidden rounded-2xl border border-[#e8d8cf] bg-[#fffdf9]">
              <h2 id="bag-summary" className="flex items-center gap-2 px-5 py-4 font-serif !text-2xl sm:px-6">
                <ReceiptText size={20} aria-hidden="true" className="text-[#70232d]" /> Order Summary
              </h2>
              <div role="status" className="flex flex-wrap items-baseline justify-between gap-2 border-y border-[#e8d8cf] bg-[#f4ebe3] px-5 py-4 sm:px-6">
                <span className="font-semibold">Order total</span>
                <strong className="text-2xl tabular-nums text-[#70232d]">{money.format(totalAmount)}</strong>
              </div>
              <div className="space-y-3 p-5 sm:p-6">
                {error && <p role="alert" className="text-sm text-[#8d1f2c]">{error}</p>}
                {customer.ready && customer.signedIn ? (
                  <button type="button" onClick={handleCheckout} disabled={isSubmitting} className={checkout}>
                    {isSubmitting ? "Placing order…" : "Place demo order"}
                  </button>
                ) : !customer.ready ? (
                  <p role="status" className="text-sm text-[#665450]">Checking your account…</p>
                ) : customer.enabled ? (
                  <Link href="/sign-in?next=cart" className={checkout}>Sign in to order</Link>
                ) : (
                  <p className="text-sm text-[#665450]">Sign-in is currently unavailable.</p>
                )}
                <p className="text-sm text-[#665450]">Demo checkout. No payment is collected.</p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
};

export default Cart;