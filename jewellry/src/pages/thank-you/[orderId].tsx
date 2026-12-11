import Head from "next/head";
import { ArrowLeft, Package, ReceiptText } from "lucide-react";
import { API_URL } from "@/lib/api";
import { useCustomer } from "@/lib/customerAuth";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

type Order = {
  orderId: string;
  status: string;
  createdAt: string;
  totalAmount: number;
  items: { _id: string; productId: string; title?: string; mainimage?: string; size?: string; price: number; quantity: number }[];
};
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const date = new Intl.DateTimeFormat("en-US", { dateStyle: "long" });
const statusStyles: Record<string, string> = {
  Processing: "bg-[#f5ebd9] text-[#70471e]",
  Shipped: "bg-[#e6edf5] text-[#294666]",
  Delivered: "bg-[#e6efe7] text-[#275638]",
  Cancelled: "bg-[#f5e6e7] text-[#70232d]",
};

export default function OrderDetails() {
  const { isReady, query } = useRouter();
  const { orderId } = query;
  const { ready, signedIn, userId, getToken } = useCustomer();
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("Loading order…");

  useEffect(() => {
    if (!isReady || !ready || typeof orderId !== "string") return;
    const controller = new AbortController();
    setOrder(null);
    setMessage("Loading order…");
    void (async () => {
      try {
        const token = signedIn ? await getToken() : null;
        if (signedIn && !token) throw new Error("Sign in again to view your order.");
        const response = await fetch(`${API_URL}/orders/order-status/${encodeURIComponent(orderId)}`, {
          signal: controller.signal,
          cache: "no-store",
          headers: token ? { Authorization: "Bearer " + token } : {},
        });
        if (response.status === 404) {
          if (!controller.signal.aborted) setMessage("Order not found.");
          return;
        }
        if (!response.ok) throw new Error("We couldn’t load your order.");
        const { order } = await response.json() as { order: Order };
        if (!controller.signal.aborted) setOrder(order);
      } catch (error) {
        if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : "We couldn’t load your order.");
      }
    })();
    return () => controller.abort();
  }, [isReady, orderId, ready, signedIn, userId, getToken]);

  const itemCount = order?.items.reduce((count, item) => count + item.quantity, 0) ?? 0;
  const reference = order?.orderId.replace(/^ORD-/, "").slice(0, 8).toUpperCase();
  const orderDate = order ? new Date(order.createdAt) : null;

  return (
    <section className="min-h-[65vh] bg-[#f9f4ee] px-4 pb-16 pt-28 text-[#301a1b] sm:px-8 md:pt-32">
      <Head><title>Order Details | BLINGG</title></Head>
      <div className="mx-auto max-w-6xl">
        <Link href={signedIn ? "/MyOrders" : "/#collections"}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#70232d] hover:underline">
          <ArrowLeft size={17} aria-hidden="true" /> {signedIn ? "Back to My Orders" : "Explore the collection"}
        </Link>
        <header className="mt-3 flex flex-wrap items-end justify-between gap-4 border-b border-[#e8d8cf] pb-5 sm:pb-7">
          <div>
            <h1 className="font-serif !text-4xl sm:!text-5xl">Order Details</h1>
            {order && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#665450]">
                <span className="font-semibold text-[#70232d]">Order #{reference}</span>
                {orderDate && Number.isFinite(orderDate.getTime()) && (
                  <time dateTime={order.createdAt}>{date.format(orderDate)}</time>
                )}
              </div>
            )}
          </div>
          {order && <span className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${statusStyles[order.status] || "bg-white text-[#665450]"}`}>{order.status}</span>}
        </header>

        {!order ? <p role="status" className="mt-6 rounded-2xl border border-[#e8d8cf] bg-[#fffdf9] p-6">{message}</p> : (
          <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-7">
            <section aria-labelledby="order-items" className="overflow-hidden rounded-2xl border border-[#e8d8cf] bg-[#fffdf9]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8d8cf] px-4 py-4 sm:px-6">
                <h2 id="order-items" className="font-serif !text-2xl">Items in your order</h2>
                <p className="text-sm text-[#665450]">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
              </div>
              <ul className="divide-y divide-[#e8d8cf] px-4 sm:px-6">
                {order.items.map(item => (
                  <li key={item._id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 sm:py-5">
                    <div className="row-span-2 grid h-16 w-16 place-items-center overflow-hidden rounded-lg bg-[#f4ebe3] text-[#70232d] sm:row-span-1 sm:h-20 sm:w-20">
                      {item.mainimage ? (
                        <img src={`${API_URL}/public/${encodeURIComponent(item.mainimage)}`} alt="" className="h-full w-full object-cover" />
                      ) : <Package size={22} aria-hidden="true" />}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/details/${encodeURIComponent(item.productId)}`} className="break-words font-medium hover:text-[#70232d] hover:underline underline-offset-4">
                        {item.title?.trim() || "View product"}
                      </Link>
                      <p className="mt-1 text-sm text-[#665450]">{item.size && `Size ${item.size} · `}Qty {item.quantity}</p>
                    </div>
                    <p className="col-start-2 font-semibold tabular-nums sm:col-start-3">{money.format(item.price * item.quantity)}</p>
                  </li>
                ))}
              </ul>
            </section>

            <aside aria-labelledby="order-summary" className="overflow-hidden rounded-2xl border border-[#e8d8cf] bg-[#fffdf9]">
              <div className="p-5 sm:p-6">
                <h2 id="order-summary" className="flex items-center gap-2 font-serif !text-2xl">
                  <ReceiptText size={20} aria-hidden="true" className="text-[#70232d]" /> Order summary
                </h2>
                <p className="mt-4 break-all text-xs text-[#665450]">{order.orderId}</p>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#e8d8cf] bg-[#f4ebe3] px-5 py-4 sm:px-6">
                <span className="font-semibold">Order total</span>
                <strong className="text-2xl font-semibold tabular-nums text-[#70232d]">{money.format(order.totalAmount)}</strong>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}