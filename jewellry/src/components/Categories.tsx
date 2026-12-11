import Link from "next/link";

import { catalogCategories, categoryImage } from "@/lib/catalogCategories";

export default function Categories() {
  return (
    <section id="collections" aria-labelledby="collections-title" className="scroll-mt-32 bg-[#f9f4ee] text-[#301a1b]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <h2 id="collections-title" className="mb-6 font-serif text-3xl sm:mb-8 sm:text-4xl">
          Shop by Category
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {catalogCategories.map(({ name, image }) => (
            <li key={name}>
              <Link
                href={`/NavPage/${name}`}
                className="group relative isolate flex aspect-[4/5] items-end overflow-hidden bg-[#571920] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#571920]"
              >
                <img
                  src={categoryImage(image, 600)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 -z-20 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                />
                <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                <span className="flex w-full items-center justify-between gap-2 p-3 font-serif text-lg sm:p-5 sm:text-2xl">
                  {name} <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
