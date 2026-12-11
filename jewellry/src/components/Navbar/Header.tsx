import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, Heart, Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { useRouter } from "next/router";
import { useSelector } from "react-redux";
import { catalogCategories, categoryImage } from "@/lib/catalogCategories";
import { useCustomer } from "@/lib/customerAuth";
import logo from "../../../public/blingg-gg.webp";
import type store from "../../../redux/store";

const links = [
  { name: "Home", href: "/" },
  { name: "About", href: "/About" },
  { name: "Contact", href: "/Contact" },
] as const;

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#70232d]";
const iconButton = `relative grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-[#f4e8e1] ${focus}`;
const desktopLink = `flex h-full items-center border-b-2 px-1 text-sm font-medium hover:text-[#70232d] ${focus}`;
const mobileLink = `flex min-h-12 w-full items-center justify-between rounded-lg px-3 text-base font-medium hover:bg-[#f4e8e1] ${focus}`;
type ShopMode = "closed" | "hover" | "pinned";

function ShopCards({ currentPath, mobile = false, onNavigate }: { currentPath: string; mobile?: boolean; onNavigate: () => void }) {
  return (
    <ul className={mobile ? "grid grid-cols-2 gap-2 pb-2" : "mx-auto grid max-w-4xl grid-cols-4 gap-5 px-6 py-5"}>
      {catalogCategories.map(({ name, image }) => {
        const href = `/NavPage/${name}`;
        const active = currentPath === href.toLowerCase();
        return (
          <li key={name}>
            <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
              className={`group relative isolate flex items-end overflow-hidden rounded-lg bg-[#571920] text-white ${focus} ${mobile ? "aspect-[5/4]" : "aspect-[4/3]"} ${active ? "ring-2 ring-[#70232d] ring-offset-2" : ""}`}>
              <img src={categoryImage(image, mobile ? 300 : 460)} alt="" decoding="async"
                className="absolute inset-0 -z-20 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105" />
              <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
              <span className={`w-full font-serif ${mobile ? "p-2.5 text-base" : "p-3 text-xl"}`}>{name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Header() {
  const router = useRouter();
  const customer = useCustomer();
  const accountLink = customer.signedIn ? "/MyOrders" : "/sign-in";
  const path = router.asPath.split(/[?#]/)[0].replace(/\/$/, "").toLowerCase() || "/";
  const shopActive = path.startsWith("/navpage/") || path.startsWith("/details/") || path === "/category";
  const quantity = useSelector((state: ReturnType<typeof store.getState>) =>
    state.cart.items.reduce((total, item) => total + item.quantity, 0)
  );
  const [shopMode, setShopMode] = useState<ShopMode>("closed");
  const [mobileShop, setMobileShop] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const shop = useRef<HTMLLIElement>(null);
  const shopButton = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const shopOpen = shopMode !== "closed";

  useEffect(() => {
    const closeNavigation = () => {
      setShopMode("closed");
      drawer.current?.close();
    };
    router.events.on("routeChangeStart", closeNavigation);
    return () => router.events.off("routeChangeStart", closeNavigation);
  }, [router.events]);

  useEffect(() => {
    if (!shopOpen) return;
    const outsideClick = (event: PointerEvent) => {
      if (!shop.current?.contains(event.target as Node)) setShopMode("closed");
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (shop.current?.contains(document.activeElement)) {
        event.preventDefault();
        shopButton.current?.focus();
      }
      setShopMode("closed");
    };
    document.addEventListener("pointerdown", outsideClick);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outsideClick);
      document.removeEventListener("keydown", escape);
    };
  }, [shopOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const onResize = () => {
      if (desktop.matches) drawer.current?.close();
      else setShopMode("closed");
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = overflow; };
  }, [drawerOpen]);

  function openDrawer() {
    if (!drawer.current || drawer.current.open) return;
    setMobileShop(shopActive);
    drawer.current.showModal();
    setDrawerOpen(true);
  }

  function renderLink(link: typeof links[number], mobile = false) {
    const active = path === link.href.toLowerCase();
    const style = mobile
      ? active ? "bg-[#f4e8e1] text-[#70232d]" : ""
      : active ? "border-[#70232d] text-[#70232d]" : "border-transparent";
    return (
      <li key={link.href} className={mobile ? "" : "h-full"}>
        <Link href={link.href} aria-current={active ? "page" : undefined}
          onClick={mobile ? () => drawer.current?.close() : undefined}
          className={`${mobile ? mobileLink : desktopLink} ${style}`}>{link.name}</Link>
      </li>
    );
  }

  return (
    <nav aria-label="Main navigation" className="fixed inset-x-0 top-0 z-50 border-b border-[#e8d8cf] bg-[#fffdf9]/95 text-[#301a1b] shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-[87px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label="BLINGG home" className={`block w-fit shrink-0 rounded ${focus}`}>
          <Image src={logo} alt="BLINGG" width={152} height={30} className="h-auto w-[132px] sm:w-[152px]" priority unoptimized />
        </Link>

        <ul className="hidden h-full items-center gap-6 md:flex lg:gap-9">
          {renderLink(links[0])}
          {renderLink(links[1])}
          <li ref={shop} className="h-full"
            onPointerEnter={event => {
              if (event.pointerType === "mouse") setShopMode(mode => mode === "closed" ? "hover" : mode);
            }}
            onPointerLeave={() => {
              if (!shop.current?.contains(document.activeElement)) setShopMode(mode => mode === "hover" ? "closed" : mode);
            }}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) setShopMode("closed");
            }}>
            <button ref={shopButton} type="button" aria-expanded={shopOpen} aria-controls="desktop-shop"
              onClick={() => setShopMode(mode => mode === "pinned" ? "closed" : "pinned")}
              className={`${desktopLink} gap-1 ${shopActive ? "border-[#70232d] text-[#70232d]" : "border-transparent"}`}>
              Shop <ChevronDown size={14} aria-hidden="true" className={shopOpen ? "rotate-180" : ""} />
            </button>
            <div id="desktop-shop" hidden={!shopOpen}
              className="absolute inset-x-0 top-full max-h-[calc(100dvh_-_88px)] overflow-y-auto border-y border-[#e8d8cf] bg-[#fffdf9] shadow-lg">
              {shopOpen && <ShopCards currentPath={path} onNavigate={() => setShopMode("closed")} />}
            </div>
          </li>
          {renderLink(links[2])}
        </ul>

        <div className="flex items-center gap-1 justify-self-end">
          <Link href="/favorites" aria-label="Favorites" aria-current={path === "/favorites" ? "page" : undefined}
            className={`${iconButton} hidden md:grid ${path === "/favorites" ? "bg-[#f4e8e1] text-[#70232d]" : ""}`}>
            <Heart size={21} aria-hidden="true" />
          </Link>
          {customer.enabled && customer.ready && (
            <Link href={accountLink} aria-label={customer.signedIn ? "My Orders" : "Sign in"}
              aria-current={path === accountLink.toLowerCase() ? "page" : undefined}
              className={iconButton}>
              <UserRound size={21} aria-hidden="true" />
            </Link>
          )}
          <Link href="/cart" aria-label={quantity ? `Shopping bag, ${quantity} items` : "Shopping bag"}
            aria-current={path === "/cart" ? "page" : undefined}
            className={`${iconButton} ${path === "/cart" ? "bg-[#f4e8e1] text-[#70232d]" : ""}`}>
            <ShoppingBag size={22} aria-hidden="true" />
            {quantity > 0 && <span aria-hidden="true" className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-[#70232d] px-1 text-[11px] font-semibold text-white">{quantity > 99 ? "99+" : quantity}</span>}
          </Link>
          <button type="button" aria-label="Open menu" aria-expanded={drawerOpen} aria-controls="mobile-navigation"
            onClick={openDrawer} className={`${iconButton} md:hidden`}>
            <Menu size={24} aria-hidden="true" />
          </button>
        </div>
      </div>

      <dialog ref={drawer} id="mobile-navigation" aria-labelledby="mobile-navigation-title" onClose={() => setDrawerOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(100vw,24rem)] max-w-none overflow-y-auto border-l border-[#e8d8cf] bg-[#fffdf9] p-0 text-[#301a1b] shadow-xl backdrop:bg-black/45">
        <div className="min-h-full px-4 pb-6 pt-4">
          <div className="mb-3 flex items-center justify-between border-b border-[#e8d8cf] pb-3">
            <h2 id="mobile-navigation-title" className="font-serif !text-2xl">Menu</h2>
            <button type="button" aria-label="Close menu" className={iconButton} onClick={() => drawer.current?.close()}>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <ul className="space-y-1">
            {renderLink(links[0], true)}
            {renderLink(links[1], true)}
            <li>
              <button type="button" aria-expanded={mobileShop} aria-controls="mobile-shop"
                onClick={() => setMobileShop(open => !open)}
                className={`${mobileLink} ${shopActive ? "bg-[#f4e8e1] text-[#70232d]" : ""}`}>
                Shop <ChevronDown size={17} aria-hidden="true" className={mobileShop ? "rotate-180" : ""} />
              </button>
              <div id="mobile-shop" hidden={!mobileShop} className="px-2 pt-2">
                {mobileShop && <ShopCards currentPath={path} mobile onNavigate={() => drawer.current?.close()} />}
              </div>
            </li>
            {renderLink(links[2], true)}
            {customer.enabled && customer.ready && (
              <li>
                <Link href={accountLink} aria-current={path === accountLink.toLowerCase() ? "page" : undefined}
                  onClick={() => drawer.current?.close()}
                  className={`${mobileLink} ${path === accountLink.toLowerCase() ? "bg-[#f4e8e1] text-[#70232d]" : ""}`}>
                  {customer.signedIn ? "My Orders" : "Sign in"} <UserRound size={20} aria-hidden="true" />
                </Link>
              </li>
            )}
            <li className="border-t border-[#e8d8cf] pt-2">
              <Link href="/favorites" aria-current={path === "/favorites" ? "page" : undefined}
                onClick={() => drawer.current?.close()}
                className={`${mobileLink} ${path === "/favorites" ? "bg-[#f4e8e1] text-[#70232d]" : ""}`}>
                Favorites <Heart size={20} aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </div>
      </dialog>
    </nav>
  );
}
