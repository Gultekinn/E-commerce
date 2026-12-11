import { useEffect, useState, type FormEvent } from "react";
import { API_URL } from "@/lib/api";

type Customer = { id: string; name: string; email: string; providers: string[]; createdAt: number };
type Order = {
  _id: string; orderId: string; status: string; totalAmount: number; createdAt: string;
  items: { title?: string; size?: string; quantity: number; price: number }[];
};
type CustomerPage = { customers: Customer[]; totalCount: number; pageSize: number };
type OrderPage = { orders: Order[]; next: string | null };

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const button = "min-h-11 rounded-lg border border-[#d6c8c0] bg-white px-4 text-sm font-medium hover:bg-[#f7efe9] disabled:opacity-50";

async function adminData<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(API_URL + path, { credentials: "include", cache: "no-store", signal });
  if (response.status === 401) throw new Error("Admin session expired. Sign in again.");
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || "Could not load data.");
  }
  return response.json();
}

function CustomerOrders({ customer }: { customer: Customer }) {
  const [cursor, setCursor] = useState<string[]>([]);
  const [page, setPage] = useState<OrderPage>();
  const [error, setError] = useState("");
  const before = cursor.at(-1);

  useEffect(() => {
    const controller = new AbortController();
    const suffix = before ? "?before=" + encodeURIComponent(before) : "";
    void adminData<OrderPage>("/admin/customers/" + encodeURIComponent(customer.id) + "/orders" + suffix, controller.signal)
      .then(data => { if (!controller.signal.aborted) setPage(data); })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [customer.id, before]);

  function changePage(next?: string) {
    setPage(undefined);
    setError("");
    setCursor(current => next ? [...current, next] : current.slice(0, -1));
  }

  return (
    <div className="space-y-3 rounded-lg bg-[#f7efe9] p-4">
      <h3 className="font-semibold">Order history</h3>
      {error ? <p role="alert">{error}</p> : !page ? <p role="status">Loading orders…</p> :
        page.orders.length === 0 ? <p>No orders placed with this account yet.</p> :
        <ul className="grid gap-3">
          {page.orders.map(order => (
            <li key={order._id} className="rounded-lg bg-[#fffdf9] p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <p className="font-semibold">{date.format(new Date(order.createdAt))} · {order.status}</p>
                <p className="font-semibold">{money.format(order.totalAmount)}</p>
              </div>
              <p className="mt-1 break-all text-xs text-[#665450]">{order.orderId}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {order.items.map((item, index) => (
                  <li key={index} className="flex flex-wrap justify-between gap-x-3">
                    <span>{item.title || "Product"}{item.size && " · Size " + item.size} × {item.quantity}</span>
                    <span>{money.format(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      }
      {(cursor.length > 0 || page?.next) && <div className="flex gap-2">
        {cursor.length > 0 && <button type="button" className={button} onClick={() => changePage()}>Previous orders</button>}
        {page?.next && <button type="button" className={button} onClick={() => changePage(page.next!)}>More orders</button>}
      </div>}
    </div>
  );
}

export default function AdminCustomers() {
  const [input, setInput] = useState("");
  const [request, setRequest] = useState({ query: "", offset: 0 });
  const [page, setPage] = useState<CustomerPage>();
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: request.query, offset: String(request.offset) });
    void adminData<CustomerPage>("/admin/customers?" + params, controller.signal)
      .then(data => { if (!controller.signal.aborted) setPage(data); })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [request]);

  function load(query: string, offset: number) {
    setPage(undefined);
    setSelected(null);
    setError("");
    setRequest({ query, offset });
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    load(input.trim(), 0);
  }

  return (
    <section className="rounded-2xl border border-[#e8d8cf] bg-[#fffdf9]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e8d8cf] p-5">
        <div>
          <h2 className="font-serif !text-2xl">Customers</h2>
          {page && <p className="mt-1 text-sm text-[#665450]">{page.totalCount} {page.totalCount === 1 ? "account" : "accounts"}</p>}
        </div>
        <form onSubmit={search} className="flex w-full gap-2 sm:w-auto">
          <input aria-label="Search customers" placeholder="Search name or email" maxLength={120} value={input}
            onChange={event => setInput(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#d6c8c0] bg-white px-3 text-sm" />
          <button className={button} type="submit">Search</button>
        </form>
      </div>
      {error ? <p role="alert" className="p-5 text-[#8d1f2c]">{error}</p> : !page ? <p role="status" className="p-5">Loading customers…</p> :
        page.customers.length === 0 ? <p className="p-5">No matching accounts.</p> :
        <ul className="divide-y divide-[#e8d8cf]">
          {page.customers.map(customer => {
            const expanded = selected === customer.id;
            return (
              <li key={customer.id}>
                <button type="button" aria-expanded={expanded} aria-controls={customer.id + "-orders"}
                  onClick={() => setSelected(expanded ? null : customer.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#f7efe9]">
                  <span className="min-w-0">
                    <span className="block break-words font-semibold">{customer.name || "Unnamed customer"}</span>
                    <span className="block break-all text-sm text-[#665450]">{customer.email || "No primary email"}</span>
                  </span>
                  <span className="text-sm text-[#665450]">
                    {customer.providers.length ? customer.providers.map(provider => provider === "google" ? "Google" : provider).join(", ") : "Email"}
                    {" · Joined "}{date.format(new Date(customer.createdAt))}
                  </span>
                  <span className="text-sm font-semibold text-[#70232d]">{expanded ? "Hide orders" : "View orders"}</span>
                </button>
                <div id={customer.id + "-orders"} hidden={!expanded} className="px-5 pb-5">
                  {expanded && <CustomerOrders customer={customer} />}
                </div>
              </li>
            );
          })}
        </ul>
      }
      {page && (request.offset > 0 || request.offset + page.pageSize < page.totalCount) && (
        <div className="flex gap-2 border-t border-[#e8d8cf] p-5">
          <button className={button} type="button" disabled={!request.offset}
            onClick={() => load(request.query, Math.max(0, request.offset - page.pageSize))}>Previous</button>
          <button className={button} type="button" disabled={request.offset + page.pageSize >= page.totalCount}
            onClick={() => load(request.query, request.offset + page.pageSize)}>Next</button>
        </div>
      )}
    </section>
  );
}
