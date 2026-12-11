import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { ArrowRight, LogOut, Package } from "lucide-react";
import { API_URL } from "@/lib/api";
import { useCustomer } from "@/lib/customerAuth";

type Purchase = { _id: string; orderId: string; status: string; totalAmount: number; createdAt: string; items?: { title?: string; size?: string; quantity: number }[] };
type OrderPage = { orders: Purchase[]; next: string | null };
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const date = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const link = "font-medium text-[#70232d] underline underline-offset-4";

const statusStyle: Record<string, string> = {
  Processing: "bg-[#f5ebd9] text-[#70471e]",
  Shipped: "bg-[#e6edf5] text-[#294666]",
  Delivered: "bg-[#e6efe7] text-[#275638]",
  Cancelled: "bg-[#f5e6e7] text-[#70232d]",
};

function OrderHistory() {
  const { getToken } = useCustomer();
  const [page, setPage] = useState<OrderPage | null>(null);
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [message, setMessage] = useState("");
  const cursor = cursors[cursors.length - 1];

  useEffect(() => {
    const controller = new AbortController();
    setPage(null);
    setMessage("");
    void (async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error("Sign in again to view your orders.");
        const response = await fetch(`${API_URL}/orders/mine${cursor ? "?before=" + encodeURIComponent(cursor) : ""}`, {
          headers: { Authorization: "Bearer " + token },
          signal: controller.signal, cache: "no-store",
        });
        if (response.status === 401) throw new Error("Sign in again to view your orders.");
        if (!response.ok) throw new Error("We couldn’t load your orders. Try refreshing.");
        const result: OrderPage = await response.json();
        if (!controller.signal.aborted) setPage(result);
      } catch (error) {
        if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : "We couldn’t load your orders.");
      }
    })();
    return () => controller.abort();
  }, [cursor, getToken]);

  if (message) return <p role="alert" className="rounded-lg border border-[#e8d8cf] bg-[#fffdf9] p-5">{message}</p>;
  if (!page) return <p role="status">Loading orders…</p>;

  return (
    <>
      {page.orders.length ? <ul className="space-y-4">
        {page.orders.map(order => {
          const reference = order.orderId.replace(/^ORD-/, "").slice(0, 8).toUpperCase();
          return (
            <li key={order._id} className="overflow-hidden rounded-2xl border border-[#e8d8cf] bg-[#fffdf9]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8d8cf] bg-[#f4ebe3] px-5 py-3.5 sm:px-6">
                <div>
                  <p className="text-sm font-semibold">Order #{reference}</p>
                  <time className="text-sm text-[#665450]" dateTime={order.createdAt}>{date.format(new Date(order.createdAt))}</time>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[order.status] || "bg-white text-[#665450]"}`}>
                  {order.status}
                </span>
              </div>
              <div className="grid gap-4 px-5 py-5 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
                <div className="flex min-w-0 items-start gap-3">
                  <Package size={21} aria-hidden="true" className="mt-0.5 shrink-0 text-[#70232d]" />
                  {order.items?.length ? <ul className="min-w-0 space-y-2">
                    {order.items.slice(0, 3).map((item, index) => (
                      <li key={index} className="break-words text-sm">
                        <p className="font-medium">{item.title || "Product"}</p>
                        <p className="text-[#665450]">{item.size ? `Size ${item.size} · ` : ""}Qty {item.quantity}</p>
                      </li>
                    ))}
                    {order.items.length > 3 && <li className="text-sm text-[#665450]">+{order.items.length - 3} more</li>}
                  </ul> : <p className="text-sm text-[#665450]">See the receipt for order details.</p>}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e8d8cf] pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                  <p className="text-sm text-[#665450]">Total <span className="ml-1 font-semibold text-[#301a1b]">{money.format(order.totalAmount)}</span></p>
                  <Link href={`/thank-you/${encodeURIComponent(order.orderId)}`}
                    aria-label={`View order #${reference}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d6c8c0] px-3 text-sm font-semibold text-[#70232d] hover:bg-[#f7efe9]">
                    View order <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul> : (
        <div className="rounded-2xl border border-[#e8d8cf] bg-[#fffdf9] px-5 py-12 text-center">
          <Package size={28} aria-hidden="true" className="mx-auto mb-3 text-[#70232d]" />
          <h2 className="font-serif !text-2xl">No orders yet</h2>
          <Link href="/#collections" className={link + " mt-4 inline-block"}>Explore the collection</Link>
        </div>
      )}
      {(cursors.length > 1 || page.next) && (
        <div className="mt-4 flex gap-4">
          {cursors.length > 1 && <button type="button" onClick={() => setCursors(values => values.slice(0, -1))} className={link}>Newer orders</button>}
          {page.next && <button type="button" onClick={() => setCursors(values => [...values, page.next])} className={link}>Older orders</button>}
        </div>
      )}
    </>
  );
}

export default function MyOrders() {
  const { enabled, ready, signedIn, userId, signOut } = useCustomer();
  const [error, setError] = useState("");

  return (
    <section className="min-h-screen bg-[#f9f4ee] px-4 pb-12 pt-32 text-[#301a1b] sm:px-8">
      <Head><title>My Orders | BLINGG</title></Head>
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8d8cf] pb-5">
          <h1 className="font-serif !text-4xl">My Orders</h1>
          {signedIn && <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d6c8c0] bg-[#fffdf9] px-3 text-sm font-semibold text-[#70232d] hover:bg-[#f7efe9]" onClick={() => {
            setError("");
            void signOut().catch(() => setError("Could not sign out. Please try again."));
          }}><LogOut size={16} aria-hidden="true" /> Sign out</button>}
        </div>
        {error && <p role="alert" className="mb-3">{error}</p>}
        {!ready ? <p role="status">Checking your account…</p> : signedIn && userId ? <OrderHistory key={userId} /> : (
          <div className="rounded-lg border border-[#e8d8cf] bg-[#fffdf9] p-5">
            <p>{enabled ? "Sign in to view orders placed with your account." : "Customer sign-in is not configured on this local site yet."}</p>
            {enabled && <Link href="/sign-in" className={link + " mt-3 inline-block"}>Sign in</Link>}
          </div>
        )}
      </div>
    </section>
  );
}
