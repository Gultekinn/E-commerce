import { useRef, useState, type FormEvent } from "react";
import Head from "next/head";
import { ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import { API_URL } from "@/lib/api";

type Feedback = { type: "success" | "error"; message: string };
const field = "mt-2 block min-h-12 w-full rounded-lg border border-[#bda79e] bg-white px-3 py-2 text-base text-[#301a1b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#70232d]";

export default function Contact() {
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sending = useRef(false);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    sending.current = true;
    setIsSending(true);
    setFeedback(null);

    try {
      const response = await fetch(`${API_URL}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fields.get("name"),
          email: fields.get("email"),
          message: fields.get("message"),
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setFeedback({ type: "error", message: data?.message || "We couldn’t send your message. Please try again." });
        return;
      }

      form.reset();
      setFeedback({ type: "success", message: "Message sent. Thanks for getting in touch." });
    } catch {
      setFeedback({ type: "error", message: "We couldn’t connect. Your message is still here. Please try again." });
    } finally {
      sending.current = false;
      setIsSending(false);
    }
  }

  return (
    <>
      <Head>
        <title>Contact BLINGG | Jewelry Store</title>
        <meta name="description" content="Send BLINGG a question about a piece of jewelry or a demo order." />
      </Head>

      <section aria-labelledby="contact-title" className="bg-[#39171c] px-5 pb-10 pt-32 text-[#fff8f2] sm:px-8 sm:pb-16 sm:pt-40">
        <div className="mx-auto max-w-6xl">
          <h1 id="contact-title" className="font-serif !text-[clamp(2.6rem,7vw,5rem)] !leading-tight">Contact BLINGG</h1>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-[#f6e7e1] sm:text-lg">
            Have a question about a piece or an order? Send us a message.
          </p>
        </div>
      </section>

      <section aria-labelledby="contact-form-title" className="bg-[#f9f4ee] px-5 py-9 text-[#301a1b] sm:px-8 sm:py-14">
        <div className="mx-auto grid max-w-6xl items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)] md:gap-12">
          <aside className="min-w-0 border-l-2 border-[#70232d] pl-4 md:mt-7 md:pl-5">
            <h2 className="font-serif !text-2xl">Questions about an order?</h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#665450] sm:text-base">
              Include your order number so we can identify the right order.
            </p>
          </aside>
          <form onSubmit={sendMessage} className="min-w-0 rounded-2xl border border-[#e8d8cf] bg-[#fffdf9] p-4 shadow-sm sm:p-7">
            <h2 id="contact-form-title" className="mb-5 font-serif !text-3xl">Send a message</h2>
            <fieldset disabled={isSending} aria-busy={isSending} className="grid min-w-0 gap-4">
              <label className="block text-sm font-medium">Name
                <input name="name" type="text" autoComplete="name" minLength={2} maxLength={80} required className={field} />
              </label>
              <label className="block text-sm font-medium">Email
                <input name="email" type="email" autoComplete="email" inputMode="email" maxLength={254} required className={field} />
              </label>
              <label className="block text-sm font-medium">Message
                <textarea name="message" rows={5} minLength={10} maxLength={2000} required className={field + " resize-y"} />
              </label>
              <button type="submit" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-lg bg-[#70232d] px-5 font-semibold text-white hover:bg-[#572029] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#70232d] disabled:opacity-65 sm:justify-self-start">
                {isSending ? "Sending…" : "Send message"} <ArrowRight size={18} aria-hidden="true" />
              </button>
            </fieldset>
            {feedback && (
              <p role={feedback.type === "error" ? "alert" : "status"} className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${feedback.type === "error" ? "border-[#e0a9ae] bg-[#fff1f2] text-[#84222e]" : "border-[#adc5ae] bg-[#f0f7ed] text-[#315a3b]"}`}>
                {feedback.type === "error" ? <CircleAlert size={18} className="shrink-0" aria-hidden="true" /> : <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />}
                {feedback.message}
              </p>
            )}
          </form>
        </div>
      </section>
    </>
  );
}
