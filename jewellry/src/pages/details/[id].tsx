import { API_URL } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { Check, Heart } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../../../redux/features/cartSlice";
import { toggleFavorite } from "../../../redux/features/favoritesSlice";
import type store from "../../../redux/store";

const categories = ["rings", "bracelets", "earrings", "necklaces"] as const;
const ringSizes = ["14", "15", "16", "17"];
type Category = typeof categories[number];
type RootState = ReturnType<typeof store.getState>;
type Product = { _id: string; title: string; price: number; description?: string; mainimage: string };

export default function Detail() {
  const router = useRouter();
  const { id } = router.query;
  const dispatch = useDispatch();
  const favorites = useSelector((state: RootState) => state.favorites.items);
  const [product, setProduct] = useState<{ category: Category; item: Product } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [size, setSize] = useState("");
  const [sizeError, setSizeError] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  useEffect(() => {
    if (!router.isReady) return;
    const abort = new AbortController();
    setLoading(true);
    setLoadError(false);
    setProduct(null);
    setSize("");
    setSizeError(false);
    setAdded(null);

    void (async () => {
      try {
        if (typeof id !== "string") return;
        for (const category of categories) {
          const response = await fetch(`${API_URL}/${category}/${encodeURIComponent(id)}`, { signal: abort.signal });
          if (response.status === 404) continue;
          if (!response.ok) throw new Error("Catalog unavailable");
          const body = await response.text();
          const item: Product | null = body ? JSON.parse(body) : null;
          if (!item?._id) continue;
          if (!abort.signal.aborted) setProduct({ category, item });
          return;
        }
      } catch {
        if (!abort.signal.aborted) setLoadError(true);
      } finally {
        if (!abort.signal.aborted) setLoading(false);
      }
    })();
    return () => abort.abort();
  }, [id, router.isReady]);

  if (loading || !product) {
    return <p className="mx-auto max-w-5xl px-4 pb-16 pt-40 text-center" role="status">
      {loading ? "Loading product…" : loadError ? "We couldn’t load this product." : "Product not found."}
    </p>;
  }

  const { category, item } = product;
  const needsSize = category === "rings";
  const name = item.title.trim();
  const favorite = favorites.some(entry => entry._id === item._id);

  function addToBag() {
    if (needsSize && !size) {
      setSizeError(true);
      document.getElementById("ring-size-14")?.focus();
      return;
    }
    dispatch(addToCart({ ...item, size: needsSize ? size : undefined }));
    setAdded(needsSize ? `Size ${size} added to your bag.` : "Added to your bag.");
  }

  return (
    <section className="bg-[#f9f4ee] px-4 pb-12 pt-28 text-[#301a1b] sm:px-8 md:pt-32">
      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2 md:gap-12">
        <img src={`${API_URL}/public/${encodeURIComponent(item.mainimage)}`} alt={name}
          className="aspect-[4/5] w-full rounded-lg bg-[#f2ebe6] object-cover" />
        <div className="min-w-0 self-center">
          <h1 className="break-words font-serif !text-[clamp(2rem,6vw,3.5rem)] !leading-tight">{name}</h1>
          <p className="mt-3 text-lg font-semibold">${item.price.toFixed(2)}</p>
          {item.description && <p className="mt-4 whitespace-pre-line leading-relaxed text-[#665450]">{item.description}</p>}
          {needsSize && (
            <fieldset className="mt-6" aria-describedby={sizeError ? "ring-size-error" : undefined}>
              <legend className="font-medium">Ring size</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {ringSizes.map(option => (
                  <label key={option} className="cursor-pointer">
                    <input type="radio" name="ring-size" id={`ring-size-${option}`} value={option}
                      checked={size === option} onChange={() => { setSize(option); setSizeError(false); setAdded(null); }}
                      className="peer sr-only" />
                    <span className="grid h-11 min-w-11 place-items-center rounded border border-[#ad938a] px-2 peer-checked:bg-[#70232d] peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                      {option}
                    </span>
                  </label>
                ))}
              </div>
              {sizeError && <p id="ring-size-error" role="alert" className="mt-2 text-sm text-[#8d1f2c]">Choose a ring size to continue.</p>}
            </fieldset>
          )}
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={addToBag}
              className="min-h-12 flex-1 rounded bg-[#70232d] px-4 font-medium text-white hover:bg-[#572029]">Add to Bag</button>
            <button type="button" aria-label="Favorite" aria-pressed={favorite}
              onClick={() => dispatch(toggleFavorite({ ...item, category }))}
              className="grid min-h-12 min-w-12 place-items-center rounded border border-[#ad938a] text-[#70232d] hover:bg-[#f2e5df]">
              <Heart size={21} fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
            </button>
          </div>
          {added && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 rounded border border-[#e8d8cf] bg-[#fffdf9] px-3">
              <p role="status" className="flex items-center gap-2 py-2 text-sm"><Check size={17} aria-hidden="true" />{added}</p>
              <Link href="/cart" className="inline-flex min-h-11 items-center font-semibold text-[#70232d] underline underline-offset-4">View Bag</Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
