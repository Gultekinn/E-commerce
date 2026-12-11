import { API_URL } from "@/lib/api";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Heart, Search, ShoppingCart, SlidersHorizontal, X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { addToCart, removeFromCart } from "../../redux/features/cartSlice";
import { toggleFavorite } from "../../redux/features/favoritesSlice";
import type store from "../../redux/store";

type Product = { _id: string; title: string; price: number; mainimage: string };
type Category = "rings" | "earrings" | "bracelets" | "necklaces";
type RootState = ReturnType<typeof store.getState>;

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const priceFilters = {
  all: { label: "All prices", min: -Infinity, max: Infinity },
  "50-100": { label: "$50–$100", min: 50, max: 100 },
  "100-200": { label: "Over $100–$200", min: 100, max: 200 },
  "200+": { label: "Over $200", min: 200, max: Infinity },
} as const;

type PriceFilter = keyof typeof priceFilters;
type SortOrder = "default" | "price-asc" | "price-desc";

const selectClass = "mt-1.5 block min-h-11 w-full min-w-0 rounded border border-[#ad938a] bg-white px-2 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#70232d]";
const clearClass = "min-h-11 rounded px-2 text-sm font-medium text-[#70232d] underline underline-offset-4 disabled:text-[#665450] disabled:no-underline";

function PriceSelect({ value, onChange }: { value: PriceFilter; onChange: (value: PriceFilter) => void }) {
  return (
    <label className="block min-w-0 text-sm font-medium">
      Price range
      <select value={value} onChange={event => onChange(event.target.value as PriceFilter)} className={selectClass}>
        {Object.entries(priceFilters).map(([key, { label }]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>
    </label>
  );
}

export default function ProductCatalog({ category }: { category: Category }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [priceRange, setPriceRange] = useState<PriceFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("default");
  const dialog = useRef<HTMLDialogElement>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const dispatch = useDispatch();
  const favorites = useSelector((state: RootState) => state.favorites.items);
  const cart = useSelector((state: RootState) => state.cart.items);

  useEffect(() => {
    const controller = new AbortController();
    setProducts(null);
    setLoadError(false);
    void fetch(API_URL + "/" + category, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Catalog unavailable");
        const items: Product[] = await response.json();
        if (!controller.signal.aborted) setProducts(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      });
    return () => controller.abort();
  }, [category]);

  useEffect(() => {
    if (!filterOpen) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktop.matches) dialog.current?.close();
    };
    root.style.overflow = "hidden";
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      root.style.overflow = previousOverflow;
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [filterOpen]);

  const query = searchQuery.trim().toLowerCase();
  const hasFilters = priceRange !== "all" || searchQuery.length > 0;
  const { min, max } = priceFilters[priceRange];
  const filtered = products?.filter(product => {
    const matchesPrice = priceRange === "50-100" ? product.price >= min : product.price > min;
    return matchesPrice && product.price <= max && product.title.toLowerCase().includes(query);
  });

  if (filtered && sortOrder !== "default") {
    filtered.sort((a, b) => sortOrder === "price-asc" ? a.price - b.price : b.price - a.price);
  }

  const resultCount = filtered?.length;
  const countLabel = resultCount === undefined ? "" : `${resultCount} ${resultCount === 1 ? "product" : "products"}`;

  function openFilters() {
    dialog.current?.showModal();
    setFilterOpen(true);
  }

  function clearFilters() {
    setPriceRange("all");
    setSearchQuery("");
  }

  return (
    <section aria-label="Product catalog" className="bg-[#f9f4ee] text-[#301a1b]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
        <div className="grid gap-3 rounded-lg border border-[#e8d8cf] bg-[#fffdf9] p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(9rem,13rem)_minmax(10rem,14rem)] md:gap-x-5">
          <label className="block min-w-0 text-sm font-medium">
            Search by name
            <span className="relative mt-1.5 block">
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 text-[#665450]" />
              <input type="search" value={searchQuery} onChange={event => setSearchQuery(event.target.value)}
                placeholder="Search this collection"
                className="min-h-11 w-full rounded border border-[#ad938a] bg-white py-2 pl-10 pr-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#70232d]" />
            </span>
          </label>
          <div className="hidden md:block">
            <PriceSelect value={priceRange} onChange={setPriceRange} />
          </div>
          <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-end gap-3 md:block">
            <button type="button" onClick={openFilters} aria-haspopup="dialog"
              className="flex min-h-11 items-center gap-2 rounded border border-[#ad938a] bg-white px-3 text-sm font-medium md:hidden">
              <SlidersHorizontal size={17} aria-hidden="true" />
              {priceRange === "all" ? "Filter" : "Filter (1)"}
            </button>
            <label className="block min-w-0 text-sm font-medium">
              Sort by
              <select value={sortOrder} onChange={event => setSortOrder(event.target.value as SortOrder)}
                className={selectClass}>
                <option value="default">Featured</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </label>
          </div>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 md:col-span-3">
            <p role="status" className="text-sm text-[#665450]">
              {loadError ? "We couldn’t load this collection." : countLabel || "Loading products…"}
            </p>
            <button type="button" onClick={clearFilters} disabled={!hasFilters}
              className={clearClass}>
              Clear filters
            </button>
          </div>
        </div>

        <dialog ref={dialog} onClose={() => setFilterOpen(false)} aria-labelledby="catalog-filter-title"
          onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
          className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-[#fffdf9] p-0 text-[#301a1b] shadow-xl backdrop:bg-black/50">
          <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="catalog-filter-title" className="font-serif !text-2xl">Filter</h2>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Close filters"
                className="grid h-11 w-11 place-items-center rounded-full border border-[#e8d8cf]">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <PriceSelect value={priceRange} onChange={setPriceRange} />
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#e8d8cf] pt-3">
              <button type="button" onClick={clearFilters} disabled={!hasFilters} className={clearClass}>
                Clear filters
              </button>
              <button type="button" onClick={() => dialog.current?.close()} aria-live="polite"
                className="min-h-11 rounded bg-[#70232d] px-4 text-sm font-medium text-white">
                {countLabel ? `Show ${countLabel}` : "Show results"}
              </button>
            </div>
          </div>
        </dialog>

        {filtered?.length === 0 && (
          <p className="py-12 text-center text-[#665450]">
            {hasFilters ? "No products match your filters." : "This collection has no products yet."}
          </p>
        )}

        {filtered && filtered.length > 0 && (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map(product => {
              const name = product.title.trim();
              const isFavorite = favorites.some(item => item._id === product._id);
              const isInCart = cart.some(item => item._id === product._id && !item.size);
              return (
                <li key={product._id} className="relative flex min-w-0 flex-col rounded-lg border border-[#e8d8cf] bg-[#fffdf9]">
                  <Link href={`/details/${product._id}`}
                    className="group flex flex-1 flex-col rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#70232d]">
                    <div className="overflow-hidden rounded-t-lg bg-[#f2ebe6]">
                      <img src={`${API_URL}/public/${encodeURIComponent(product.mainimage)}`} alt="" loading="lazy"
                        className="aspect-[4/5] w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
                    </div>
                    <div className="px-3 pb-2 pt-3 sm:px-4">
                      <h2 className="break-words !text-[1rem] !leading-snug">{name}</h2>
                      <p className="mt-1 text-sm text-[#665450]">{currency.format(product.price)}</p>
                    </div>
                  </Link>
                  <button type="button" aria-label={`Favorite ${name}`} aria-pressed={isFavorite}
                    onClick={() => dispatch(toggleFavorite({ ...product, category }))}
                    className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-[#fffdf9] text-[#70232d] shadow-sm hover:bg-[#f2e5df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#70232d]">
                    <Heart size={20} fill={isFavorite ? "currentColor" : "none"} aria-hidden="true" />
                  </button>
                  {category === "rings" ? (
                    <Link href={`/details/${product._id}`}
                      className="mx-2 mb-2 flex min-h-11 items-center justify-center rounded border border-[#e8d8cf] px-1 text-xs font-medium hover:bg-[#f2e5df] sm:mx-4 sm:mb-4 sm:text-sm">
                      Select size
                    </Link>
                  ) : (
                  <button type="button" aria-label={`${isInCart ? "Remove from bag" : "Add to bag"}: ${name}`}
                    onClick={() => isInCart ? dispatch(removeFromCart(product._id)) : dispatch(addToCart(product))}
                    className="mx-2 mb-2 flex min-h-11 items-center justify-center gap-1.5 rounded border border-[#e8d8cf] px-1 text-xs font-medium hover:bg-[#f2e5df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#70232d] sm:mx-4 sm:mb-4 sm:text-sm">
                    <ShoppingCart size={15} className="shrink-0" aria-hidden="true" />
                    {isInCart ? "Remove from bag" : "Add to bag"}
                  </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
