import { useEffect, useState } from "react";
import { Inbox, RefreshCw, Trash2 } from "lucide-react";
import { API_URL } from "@/lib/api";

type Message = { _id: string; name: string; email: string; message: string; createdAt: string };
type MessagePage = { messages: Message[]; next: string | null };
const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#d6c8c0] bg-white px-3 py-2 text-sm font-medium hover:bg-[#f7efe9] disabled:opacity-60";

export default function ContactInbox() {
  const [page, setPage] = useState<MessagePage | null>(null);
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<{ error: boolean; text: string } | null>(null);
  const cursor = cursors[cursors.length - 1];

  useEffect(() => {
    const controller = new AbortController();
    const url = `${API_URL}/admin/messages${cursor ? "?before=" + encodeURIComponent(cursor) : ""}`;
    setPage(null);
    setError("");
    void fetch(url, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    }).then(async response => {
      if (response.status === 401) throw new Error("Your admin access key was rejected. Sign in again.");
      if (!response.ok) throw new Error("We couldn’t load messages. Please refresh to try again.");
      const result: MessagePage = await response.json();
      if (!controller.signal.aborted) setPage(result);
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [cursor, revision]);

  async function deleteMessage(item: Message) {
    if (deleting || !window.confirm(`Permanently delete the message from ${item.name}?`)) return;
    setDeleting(item._id);
    setDeleteNotice(null);
    try {
      const response = await fetch(`${API_URL}/admin/messages/${encodeURIComponent(item._id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok && response.status !== 404) {
        throw new Error(response.status === 401
          ? "Your admin session has expired. Sign in again."
          : "We couldn’t delete this message. Please try again.");
      }
      if (page?.messages.length === 1 && cursors.length > 1) setCursors(list => list.slice(0, -1));
      setRevision(value => value + 1);
      setDeleteNotice({ error: false, text: response.ok ? "Message deleted." : "This message was already removed." });
    } catch (error) {
      setDeleteNotice({ error: true, text: error instanceof Error ? error.message : "Could not delete this message." });
    } finally {
      setDeleting(null);
    }
  }

  return (
    <section aria-labelledby="admin-messages-title" className="rounded-2xl border border-[#e9dcd3] bg-[#fffdf9]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9dcd3] p-4 sm:p-5">
        <h2 id="admin-messages-title" className="font-serif !text-2xl">Messages</h2>
        <button type="button" className={button} disabled={!!deleting} onClick={() => { setDeleteNotice(null); setCursors([null]); setRevision(value => value + 1); }}>
          <RefreshCw size={16} aria-hidden="true" /> Refresh
        </button>
      </div>

      {deleteNotice && <p role={deleteNotice.error ? "alert" : "status"} className={`border-b border-[#e9dcd3] px-4 py-3 text-sm ${deleteNotice.error ? "text-[#8d1f2c]" : "text-[#386044]"}`}>{deleteNotice.text}</p>}
      {error ? <p role="alert" className="p-5 text-sm text-[#8d1f2c]">{error}</p> : !page ? (
        <p role="status" className="p-5 text-sm text-[#665450]">Loading messages…</p>
      ) : page.messages.length === 0 ? (
        <p className="flex items-center gap-2 p-5 text-sm text-[#665450]"><Inbox size={20} aria-hidden="true" /> No messages yet.</p>
      ) : (
        <ul className="divide-y divide-[#e9dcd3]">
          {page.messages.map(item => (
            <li key={item._id} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4 sm:px-5">
              <details className="min-w-0">
                <summary className="cursor-pointer rounded py-2 text-[#70232d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                  <span className="ml-1 break-words font-semibold">{item.name}</span>
                  <time dateTime={item.createdAt} className="ml-2 text-sm text-[#665450]">{date.format(new Date(item.createdAt))}</time>
                </summary>
                <p className="mt-2 break-all text-sm text-[#665450]">{item.email}</p>
                <p className="mt-3 whitespace-pre-wrap break-words leading-relaxed">{item.message}</p>
              </details>
              <button type="button" disabled={!!deleting} aria-label={`Delete message from ${item.name}`}
                onClick={() => deleteMessage(item)} className={button + " justify-self-start text-[#8d1f2c]"}>
                <Trash2 size={16} aria-hidden="true" /> {deleting === item._id ? "Deleting…" : "Delete"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {page && (cursors.length > 1 || page.next) && (
        <div className="flex flex-wrap justify-between gap-2 border-t border-[#e9dcd3] p-4">
          <button type="button" className={button} disabled={!!deleting || cursors.length < 2}
            onClick={() => { setPage(null); setCursors(list => list.slice(0, -1)); }}>Newer messages</button>
          <button type="button" className={button} disabled={!!deleting || !page.next}
            onClick={() => { if (page.next) { setPage(null); setCursors(list => [...list, page.next]); } }}>Older messages</button>
        </div>
      )}
    </section>
  );
}
