import Head from "next/head";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { API_URL } from "@/lib/api";
import { removeFavorite } from "../../../redux/features/favoritesSlice";
import { addToCart } from "../../../redux/features/cartSlice";
import type store from "../../../redux/store";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const action = "flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-[#e8d8cf] px-2 text-center text-sm font-medium text-[#70232d] hover:bg-[#f4ebe3]";

export default function Favorites() {
  const dispatch = useDispatch();
  const favorites = useSelector((state: ReturnType<typeof store.getState>) => state.favorites.items);
  const cart = useSelector((state: ReturnType<typeof store.getState>) => state.cart.items);

  return (
    <section className="min-h-[70vh] bg-[#f9f4ee] px-4 pb-16 pt-28 text-[#301a1b] sm:px-8 md:pt-32">
      <Head><title>Favorites | BLINGG</title></Head>
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e8d8cf] pb-5">
          <h1 className="font-serif !text-4xl sm:!text-5xl">Your Favorites</h1>
          <p aria-live="polite" className="text-sm text-[#665450]">{favorites.length} saved {favorites.length === 1 ? "piece" : "pieces"}</p>
        </header>
        {!favorites.length ? (
          <div className="mt-6 rounded-2xl border border-[#e8d8cf] bg-[#fffdf9] px-5 py-14 text-center">
            <Heart size={28} aria-hidden="true" className="mx-auto mb-3 text-[#70232d]" />
            <h2 className="font-serif !text-2xl">No favorites yet</h2>
            <Link href="/#collections" className="mt-4 inline-block font-medium text-[#70232d] underline underline-offset-4">Explore the collection</Link>
          </div>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {favorites.map(product => {
              const title = product.title.trim();
              const href = `/details/${encodeURIComponent(product._id)}`;
              const needsOptions = !product.category || product.category === "rings";
              const inBag = cart.some(item => item._id === product._id && !item.size);
              return (
                <li key={product._id} className="relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#e8d8cf] bg-[#fffdf9]">
                  <Link href={href} className="group flex flex-1 flex-col">
                    <div className="aspect-[4/5] overflow-hidden bg-[#f4ebe3]">
                      {product.mainimage && <img src={`${API_URL}/public/${encodeURIComponent(product.mainimage)}`} alt="" loading="lazy"
                        className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />}
                    </div>
                    <div className="p-3 sm:p-4">
                      <h2 className="break-words !text-base !leading-snug">{title}</h2>
                      <p className="mt-1 text-sm text-[#665450]">{currency.format(product.price)}</p>
                    </div>
                  </Link>
                  <button type="button" aria-label={`Remove ${title} from favorites`} onClick={() => dispatch(removeFavorite(product._id))}
                    className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-[#fffdf9] text-[#70232d] shadow-sm hover:bg-[#f4ebe3]">
                    <Heart size={19} fill="currentColor" aria-hidden="true" />
                  </button>
                  <div className="px-2.5 pb-3 sm:px-4 sm:pb-4">
                    {needsOptions ? (
                      <Link className={action} href={href}>{product.category === "rings" ? "Select size" : "View details"}</Link>
                    ) : inBag ? (
                      <Link className={action} href="/cart"><ShoppingBag size={16} aria-hidden="true" /> View bag</Link>
                    ) : (
                      <button type="button" className={action} aria-label={`Add to bag: ${title}`} onClick={() => dispatch(addToCart(product))}>
                        <ShoppingBag size={16} aria-hidden="true" /> Add to bag
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}