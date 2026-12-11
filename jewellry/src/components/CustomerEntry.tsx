import Head from "next/head";
import Link from "next/link";
import { SignIn, SignUp } from "@clerk/nextjs";
import { useRouter } from "next/router";
import { useCustomer } from "@/lib/customerAuth";

export default function CustomerEntry({ register = false }: { register?: boolean }) {
  const { enabled } = useCustomer();
  const { query, isReady } = useRouter();
  const title = register ? "Create an account" : "Sign in";
  const returnToCart = query.next === "cart";
  const next = returnToCart ? "/cart" : "/";
  const suffix = returnToCart ? "?next=cart" : "";

  return (
    <section className="grid min-h-screen justify-items-center bg-[#f9f4ee] px-4 pb-12 pt-32 text-[#301a1b]">
      <Head><title>{title} | BLINGG</title></Head>
      {enabled && !isReady ? <p role="status">Loading sign-in…</p> : enabled ? register ? (
        <SignUp routing="hash" signInUrl={"/sign-in" + suffix} forceRedirectUrl={next} signInForceRedirectUrl={next} />
      ) : (
        <SignIn routing="hash" signUpUrl={"/sign-up" + suffix} forceRedirectUrl={next} signUpForceRedirectUrl={next} />
      ) : (
        <div className="h-fit w-full max-w-md rounded-lg border border-[#e8d8cf] bg-[#fffdf9] p-6">
          <h1 className="font-serif !text-3xl">{title}</h1>
          <p className="mt-3 text-[#665450]">Customer sign-in is not configured on this local site yet.</p>
          <Link href="/cart" className="mt-4 inline-block font-medium text-[#70232d] underline">Back to your bag</Link>
        </div>
      )}
    </section>
  );
}
