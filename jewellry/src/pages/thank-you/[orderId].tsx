import { API_URL } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

type Order = {
  orderId: string;
  status: string;
  createdAt: string;
  totalAmount: number;
  items: { _id: string; productId: string; title?: string; size?: string; price: number; quantity: number }[];
};
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function OrderDetails() {
  const { isReady, query } = useRouter();
  const { orderId } = query;
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("Loading order…");

  useEffect(() => {
    if (!isReady || typeof orderId !== "string") return;
    const controller = new AbortController();
    setOrder(null);
    setMessage("Loading order…");
    void fetch(`${API_URL}/orders/order-status/${encodeURIComponent(orderId)}`, { signal: controller.signal })
      .then(async response => {
        if (response.status === 404) {
          if (!controller.signal.aborted) setMessage("Order not found.");
          return;
        }
        if (!response.ok) throw new Error("Order unavailable");
        const { order } = await response.json() as { order: Order };
        if (!controller.signal.aborted) setOrder(order);
      }).catch(() => {
        if (!controller.signal.aborted) setMessage("We couldn’t load your order.");
      });
    return () => controller.abort();
  }, [isReady, orderId]);

  return (
    <section className="mx-auto max-w-3xl px-4 pb-12 pt-32 text-[#301a1b] sm:px-8">
      <h1 className="mb-5 font-serif !text-3xl">Order Details</h1>
      {!order ? <p role="status">{message}</p> : (
        <div className="rounded-lg border border-[#e8d8cf] bg-[#fffdf9] p-4 sm:p-6">
          <p className="break-all text-sm text-[#665450]">{order.orderId}</p>
          <p className="mt-2 font-semibold">{order.status}</p>
          <ul className="my-4 divide-y divide-[#e8d8cf] border-y border-[#e8d8cf]">
            {order.items.map(item => (
              <li key={item._id} className="flex justify-between gap-4 py-3">
                <div>
                  <Link href={`/details/${item.productId}`} className="font-medium underline underline-offset-4">
                    {item.title?.trim() || "View product"}
                  </Link>
                  <p className="mt-1 text-sm text-[#665450]">{item.size && `Size: ${item.size} · `}Quantity: {item.quantity}</p>
                </div>
                <p>{money.format(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <p className="font-semibold">Total: {money.format(order.totalAmount)}</p>
        </div>
      )}
    </section>
  );
}
