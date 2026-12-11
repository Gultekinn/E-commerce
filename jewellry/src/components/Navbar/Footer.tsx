import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { catalogCategories } from "@/lib/catalogCategories";
import logo from "../../../public/blingg-gg.webp";
import styles from "./Footer.module.css";

const shopLinks = catalogCategories.map(({ name }) => ({ label: name, href: `/NavPage/${name}` }));
const pageLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/About" },
  { label: "Favorites", href: "/favorites" },
  { label: "Shopping Bag", href: "/cart" },
];
const linkClass = "inline-flex min-h-10 items-center text-sm leading-snug text-[#58433e] hover:text-[#70232d] hover:underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#70232d]";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-7 px-5 py-9 sm:px-8 md:grid-cols-[1.25fr_1fr_1fr_1.15fr] md:py-12">
        <div className="col-span-2 md:col-span-1">
          <Link href="/" aria-label="BLINGG home" className="inline-block rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#70232d]">
            <Image src={logo} alt="BLINGG" className="h-auto w-36" />
          </Link>
        </div>
        <nav aria-labelledby="footer-shop">
          <h2 id="footer-shop" className="mb-1 font-serif !text-xl text-[#70232d]">Shop</h2>
          <ul>
            {shopLinks.map(({ label, href }) => <li key={href}><Link href={href} className={linkClass}>{label}</Link></li>)}
          </ul>
        </nav>
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className="mb-1 font-serif !text-xl text-[#70232d]">Explore</h2>
          <ul>
            {pageLinks.map(({ label, href }) => <li key={href}><Link href={href} className={linkClass}>{label}</Link></li>)}
          </ul>
        </nav>
        <div className="col-span-2 border-t border-[#e8d8cf] pt-5 md:col-span-1 md:border-0 md:pt-0">
          <h2 className="mb-1 font-serif !text-xl text-[#70232d]">Contact</h2>
          <Link href="/Contact" className={linkClass + " gap-2"}>
            Send us a message <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className={styles.legal}>
        <p className="mx-auto max-w-6xl px-5 py-4 text-xs sm:px-8">© BLINGG Jewelry</p>
      </div>
    </footer>
  );
}