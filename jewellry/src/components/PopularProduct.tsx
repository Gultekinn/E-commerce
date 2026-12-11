import { API_URL } from "@/lib/api";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Product = { _id: string; title: string; price: number; mainimage: string };
const categories = ["rings", "earrings", "bracelets", "necklaces"];
const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function PopularProduct() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const track = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.allSettled(categories.map(async category => {
      const response = await fetch(API_URL + "/" + category, { signal: controller.signal });
      if (!response.ok) throw new Error("Catalog unavailable");
      const items: Product[] = await response.json();
      return items.filter(item => item.title && item.mainimage && Number.isFinite(item.price)).slice(0, 2);
    })).then(results => {
      if (controller.signal.aborted) return;
      const lists = results.map(result => result.status === "fulfilled" ? result.value : []);
      setProducts(lists.flatMap(items => items.slice(0, 1)).concat(lists.flatMap(items => items.slice(1))));
    });
    return () => controller.abort();
  }, []);

  function updateEdges() {
    const list = track.current;
    if (!list) return;
    setEdges({
      start: list.scrollLeft <= 2,
      end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 2,
    });
  }

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(list);
    return () => observer.disconnect();
  }, [products]);

  function move(direction: number) {
    const list = track.current;
    const first = list?.firstElementChild as HTMLElement | null;
    const second = first?.nextElementSibling as HTMLElement | null;
    if (!list || !first || !second) return;
    const step = second.offsetLeft - first.offsetLeft;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    list.scrollBy({ left: direction * step, behavior });
  }

  return (
    <section aria-labelledby="featured-title" className="bg-[#fffdf9] text-[#301a1b]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
          <h2 id="featured-title" className="min-w-0 font-serif !text-[clamp(1.65rem,7vw,2.25rem)] leading-tight">Featured Jewelry</h2>
          {(!edges.start || !edges.end) && (
            <div className="flex shrink-0 gap-2">
              <button type="button" aria-label="Previous products" aria-controls="featured-products"
                disabled={edges.start} onClick={() => move(-1)}
                className="h-11 w-11 rounded-full border border-[#ab8882] text-lg enabled:hover:bg-[#f2e5df] disabled:opacity-35">←</button>
              <button type="button" aria-label="Next products" aria-controls="featured-products"
                disabled={edges.end} onClick={() => move(1)}
                className="h-11 w-11 rounded-full border border-[#ab8882] text-lg enabled:hover:bg-[#f2e5df] disabled:opacity-35">→</button>
            </div>
          )}
        </div>
        {!products?.length && (
          <p role="status">
            {products === null ? "Loading jewelry…" : "Jewelry is temporarily unavailable."}
          </p>
        )}
        <ul id="featured-products" ref={track} onScroll={updateEdges}
          className="relative grid snap-x snap-mandatory auto-cols-[76%] grid-flow-col gap-4 overflow-x-auto pb-4 sm:auto-cols-[46%] sm:gap-5 lg:auto-cols-[calc((100%_-_3.75rem)/4)]">
          {products?.map(product => (
            <li key={product._id} className="snap-start">
              <Link href={"/details/" + product._id}
                className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#571920]">
                <div className="overflow-hidden bg-[#f4efea]">
                  <img src={API_URL + "/public/" + encodeURIComponent(product.mainimage)}
                    alt={product.title} className="aspect-[4/5] w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                    loading="lazy" decoding="async" />
                </div>
                <h3 className="mt-3 font-medium leading-snug">{product.title.trim()}</h3>
                <p className="mt-1 text-sm text-[#665450]">{price.format(product.price)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

