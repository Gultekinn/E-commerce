import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, ImageIcon, Package, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { API_URL } from "@/lib/api";
import ContactInbox from "@/components/ContactInbox";
import AdminCustomers from "@/components/AdminCustomers";

const categories = {
  rings: "Rings",
  earrings: "Earrings",
  bracelets: "Bracelets",
  necklaces: "Necklaces",
} as const;
type Category = keyof typeof categories;
type Product = { _id: string; title: string; price: number; mainimage?: string; description?: string };
type Draft = { title: string; price: string; description: string; category: Category; image: File | null };

const categoryKeys = Object.keys(categories) as Category[];
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const control = "mt-1.5 block min-h-11 w-full rounded-lg border border-[#bdada6] bg-white px-3 py-2 text-[#302022] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#70232d]";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#70232d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#59202a] disabled:opacity-60";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#d6c8c0] bg-white px-3 py-2 text-sm font-medium hover:bg-[#f7efe9] disabled:opacity-60";

async function requireOk(response: Response) {
  if (response.ok) return response;
  if (response.status === 401) throw new Error("Your admin access key was rejected. Sign in again.");
  const data = await response.json().catch(() => null);
  throw new Error(data?.error || data?.message || "The request could not be completed.");
}

export default function AdminPage() {
  const [accessKey, setAccessKey] = useState("");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();
  const section = router.query.section === "messages" || router.query.section === "customers" ? router.query.section : "catalog";
  const [signInError, setSignInError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [category, setCategory] = useState<Category>("rings");
  const [products, setProducts] = useState<Product[] | null>(null);
  const [query, setQuery] = useState("");
  const [listError, setListError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const editor = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    const abort = new AbortController();
    void fetch(`${API_URL}/admin/session`, {
      credentials: "include", cache: "no-store", signal: abort.signal,
    }).then(async response => {
      if (response.status !== 401) await requireOk(response);
      if (!abort.signal.aborted) setSignedIn(response.ok);
    }).catch(error => {
      if (!abort.signal.aborted) {
        setSignInError(error instanceof Error ? error.message : "Admin sign-in is unavailable.");
        setSignedIn(false);
      }
    });
    return () => abort.abort();
  }, []);

  useEffect(() => {
    if (!signedIn || section !== "catalog") return;
    const abort = new AbortController();
    setProducts(null);
    setListError("");
    void fetch(`${API_URL}/${category}`, { signal: abort.signal, cache: "no-store" })
      .then(requireOk).then(response => response.json())
      .then((items: Product[]) => { if (!abort.signal.aborted) setProducts(items); })
      .catch(error => { if (!abort.signal.aborted) setListError(error.message); });
    return () => abort.abort();
  }, [signedIn, section, category, revision]);

  useEffect(() => {
    if (draft && !editor.current?.open) editor.current?.showModal();
  }, [draft]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSigningIn(true);
    setSignInError("");
    try {
      await requireOk(await fetch(`${API_URL}/admin/session`, {
        method: "POST", credentials: "include",
        headers: { Authorization: "Bearer " + accessKey.trim() }, cache: "no-store",
      }));
      setSignedIn(true);
      setAccessKey("");
    } catch (error) {
      setSignInError(error instanceof Error ? error.message : "Admin sign-in is unavailable.");
    } finally {
      setSigningIn(false);
    }
  }

  function openEditor(product: Product | null) {
    setEditing(product);
    setFormError("");
    setDraft({
      title: product?.title ?? "",
      price: product ? String(product.price) : "",
      description: product?.description ?? "",
      category,
      image: null,
    });

  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy.current) return;
    if (!draft.title.trim() || !draft.price.trim() || !Number.isFinite(Number(draft.price)) || Number(draft.price) < 0) {
      setFormError("Enter a product name and a valid price.");
      return;
    }
    if (draft.image && draft.image.size > 5 * 1024 * 1024) {
      setFormError("Choose an image that is 5 MB or smaller.");
      return;
    }

    const data = new FormData();
    data.set("title", draft.title);
    data.set("price", draft.price);
    data.set("description", draft.description);
    if (draft.image) data.set("mainimage", draft.image);
    busy.current = true;
    setSaving(true);
    setFormError("");
    try {
      const id = editing ? "/" + encodeURIComponent(editing._id) : "";
      const response = await fetch(`${API_URL}/${draft.category}${id}`, {
        method: editing ? "PUT" : "POST",
        credentials: "include",
        body: data,
      });
      await requireOk(response);
      setCategory(draft.category);
      setQuery("");
      setRevision(value => value + 1);
      setNotice(editing ? "Product updated." : "Product added.");
      editor.current?.close();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save product.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (busy.current || !window.confirm(`Delete “${product.title.trim()}” from ${categories[category]}?`)) return;
    busy.current = true;
    setDeleting(product._id);
    setNotice("");
    setListError("");
    try {
      await requireOk(await fetch(`${API_URL}/${category}/${encodeURIComponent(product._id)}`, {
        method: "DELETE", credentials: "include",
      }));
      setNotice("Product deleted.");
      setRevision(value => value + 1);
    } catch (error) {
      setListError(error instanceof Error ? error.message : "Could not delete product.");
    } finally {
      busy.current = false;
      setDeleting(null);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setListError("");
    try {
      await requireOk(await fetch(`${API_URL}/admin/session`, { method: "DELETE", credentials: "include" }));
      setProducts(null);
      setNotice("");
      setSignedIn(false);
    } catch (error) {
      setListError(error instanceof Error ? error.message : "Could not sign out. Try again.");
    } finally {
      setSigningOut(false);
    }
  }

  function changeSection(next: "catalog" | "messages" | "customers") {
    void router.replace({ pathname: "/Admin", query: next === "catalog" ? {} : { section: next } }, undefined, {
      shallow: true, scroll: false,
    });
  }

  if (signedIn === null) {
    return <p role="status" className="mx-auto max-w-6xl px-4 pb-16 pt-32">Checking admin session…</p>;
  }

  if (!signedIn) {
    return (
      <section className="bg-[#f9f4ee] px-4 pb-16 pt-32 text-[#302022]">
        <form onSubmit={signIn} className="mx-auto max-w-sm rounded-2xl border border-[#e9dcd3] bg-[#fffdf9] p-6 shadow-sm">
          <h1 className="mb-5 font-serif !text-3xl">Admin sign-in</h1>
          <label className="block text-sm font-medium">Access key
            <input type="password" autoComplete="current-password" value={accessKey}
              onChange={event => setAccessKey(event.target.value)} className={control} required />
          </label>
          <button disabled={signingIn} className={primary + " mt-4 w-full"}>{signingIn ? "Signing in…" : "Sign in"}</button>
          {signInError && <p role="alert" className="mt-3 text-sm text-[#8d1f2c]">{signInError}</p>}
        </form>
      </section>
    );
  }

  const filtered = products?.filter(item => item.title.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <section className="min-h-screen bg-[#f9f4ee] px-4 pb-14 pt-28 text-[#302022] sm:px-8 md:pt-32">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#39171c] p-5 text-[#fff8f2] sm:p-7">
          <h1 className="font-serif !text-3xl sm:!text-4xl">BLINGG Admin</h1>
          <button type="button" disabled={!!deleting || signingOut} onClick={signOut}
            className="min-h-11 rounded-lg border border-white/40 px-4 text-sm hover:bg-white/10">
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </header>

        <nav aria-label="Admin sections" className="mb-5 flex flex-wrap gap-2">
          <button type="button" aria-pressed={section === "catalog"} disabled={!!deleting}
            onClick={() => changeSection("catalog")} className={section === "catalog" ? primary : secondary}>Catalog</button>
          <button type="button" aria-pressed={section === "messages"} disabled={!!deleting}
            onClick={() => changeSection("messages")} className={section === "messages" ? primary : secondary}>Messages</button>
          <button type="button" aria-pressed={section === "customers"} disabled={!!deleting}
            onClick={() => changeSection("customers")} className={section === "customers" ? primary : secondary}>Customers</button>
        </nav>
        {section === "messages" && listError && <p role="alert" className="mb-4 text-sm text-[#8d1f2c]">{listError}</p>}
        {section === "customers" ? <AdminCustomers /> : section === "messages" ? <ContactInbox /> : (
          <>
            <nav aria-label="Product categories" className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {categoryKeys.map(value => (
                <button key={value} type="button" aria-pressed={category === value} disabled={!!deleting}
                  onClick={() => { if (category !== value) setProducts(null); setCategory(value); setQuery(""); setNotice(""); }}
                  className={`min-h-11 rounded-lg border px-3 py-2 text-sm font-semibold ${category === value ? "border-[#70232d] bg-[#70232d] text-white" : "border-[#d6c8c0] bg-[#fffdf9] hover:bg-[#f4e8e0]"}`}>
                  {categories[value]}
                </button>
              ))}
            </nav>

            <div className="rounded-2xl border border-[#e9dcd3] bg-[#fffdf9]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9dcd3] p-4 sm:p-5">
                <div className="min-w-0">
                  <h2 className="font-serif !text-2xl">{categories[category]}</h2>
                  <p className="text-sm text-[#665450]">{filtered ? `${filtered.length} of ${products?.length} products` : listError ? "Catalog unavailable" : "Loading products…"}</p>
                </div>
                <button type="button" onClick={() => openEditor(null)} disabled={!!deleting} className={primary}><Plus size={18} aria-hidden="true" /> Add product</button>
                <label className="relative block w-full">
                  <span className="sr-only">Search products</span>
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-[#665450]" size={18} />
                  <input type="search" value={query} onChange={event => setQuery(event.target.value)}
                    placeholder={`Search ${categories[category].toLowerCase()}`} className={control + " !mt-0 !pl-10"} />
                </label>
              </div>

              {notice && <p role="status" className="border-b border-[#e9dcd3] px-5 py-3 text-sm font-medium text-[#386044]">{notice}</p>}
              {listError && <p role="alert" className="px-5 py-3 text-sm text-[#8d1f2c]">{listError}</p>}
              {filtered?.length === 0 && (
                <p className="flex items-center gap-2 p-5 text-sm text-[#665450]"><Package size={20} aria-hidden="true" />
                  {query.trim() ? "No products match your search." : "No products in this category yet."}
                </p>
              )}
              <ul className="divide-y divide-[#e9dcd3]">
                {filtered?.map(product => (
                  <li key={product._id} className="grid grid-cols-[3.75rem_minmax(0,1fr)] items-center gap-3 p-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:p-5">
                    {product.mainimage ? (
                      <img src={`${API_URL}/public/${encodeURIComponent(product.mainimage)}`} alt="" loading="lazy" className="aspect-square w-full rounded-lg bg-[#f2ebe6] object-cover" />
                    ) : <span className="grid aspect-square place-items-center rounded-lg bg-[#f2ebe6]"><ImageIcon aria-hidden="true" /></span>}
                    <div className="min-w-0">
                      <Link href={`/details/${product._id}`} className="inline-flex items-center gap-1 break-words font-semibold hover:underline">
                        {product.title.trim()} <ArrowUpRight size={15} className="shrink-0" aria-hidden="true" />
                      </Link>
                      <p className="text-sm text-[#665450]">{money.format(product.price)}</p>
                      {product.description && <p className="mt-1 line-clamp-2 text-sm text-[#665450]">{product.description}</p>}
                    </div>
                    <div className="col-start-2 flex flex-wrap gap-2 sm:col-start-3">
                      <button type="button" aria-label={`Edit ${product.title.trim()}`} onClick={() => openEditor(product)} disabled={!!deleting} className={secondary}>Edit</button>
                      <button type="button" aria-label={`Delete ${product.title.trim()}`} onClick={() => deleteProduct(product)} disabled={!!deleting}
                        className={secondary + " text-[#8d1f2c]"}>{deleting === product._id ? "Deleting…" : "Delete"}</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      <dialog ref={editor} aria-labelledby="product-editor-title" onClose={() => setDraft(null)}
        onCancel={event => { if (busy.current) event.preventDefault(); }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_1.5rem)] max-w-xl overflow-y-auto rounded-2xl bg-[#fffdf9] p-0 text-[#302022] shadow-xl backdrop:bg-black/55">
        {draft && (
          <form onSubmit={saveProduct} className="space-y-4 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 id="product-editor-title" className="font-serif !text-2xl">{editing ? "Edit product" : "Add product"}</h2>
              <button type="button" aria-label="Close product editor" disabled={saving} onClick={() => editor.current?.close()} className={secondary}><X size={20} aria-hidden="true" /></button>
            </div>
            <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium sm:col-span-2">Product name
                <input value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} className={control} maxLength={200} required />
              </label>
              <label className="block text-sm font-medium">Category
                <select value={draft.category} disabled={!!editing} onChange={event => setDraft({ ...draft, category: event.target.value as Category })} className={control}>
                  {categoryKeys.map(value => <option key={value} value={value}>{categories[value]}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">Price (USD)
                <input type="number" min="0" step="0.01" value={draft.price} onChange={event => setDraft({ ...draft, price: event.target.value })} className={control} required />
              </label>
              <label className="block text-sm font-medium sm:col-span-2">Description
                <textarea value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} rows={4} maxLength={4000} className={control} />
              </label>
              <label className="block text-sm font-medium sm:col-span-2">{editing ? "Replace image (optional)" : "Product image"}
                <input type="file" accept="image/jpeg,image/png,image/webp" required={!editing}
                  onChange={event => setDraft({ ...draft, image: event.target.files?.[0] ?? null })} className={control} />
                <span className="mt-1 block text-xs text-[#665450]">JPG, PNG or WebP, up to 5 MB.</span>
              </label>
            </fieldset>
            {formError && <p role="alert" className="text-sm text-[#8d1f2c]">{formError}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" disabled={saving} onClick={() => editor.current?.close()} className={secondary}>Cancel</button>
              <button type="submit" disabled={saving} className={primary}>{saving ? "Saving…" : editing ? "Save changes" : "Add product"}</button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}
