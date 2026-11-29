import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarDays, MessageCircle, Phone, Ruler, Shirt, Home, Send } from "lucide-react";
import { Button, Empty, Field, Modal, StarInput, StatusPill, Spinner, useToast } from "./ui";
import { TapeTracker } from "./Tape";
import { api, errMsg } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { date, dateTime, inr, relDays } from "../lib/format";
import type { Booking, BookingStatus } from "../lib/types";

const TABS: { key: string; label: string; match: (s: BookingStatus) => boolean }[] = [
  { key: "active", label: "Active", match: (s) => !["Delivered", "Declined", "Cancelled"].includes(s) },
  { key: "new", label: "New requests", match: (s) => s === "Requested" },
  { key: "done", label: "Delivered", match: (s) => s === "Delivered" },
  { key: "closed", label: "Closed", match: (s) => s === "Declined" || s === "Cancelled" },
  { key: "all", label: "All", match: () => true },
];

export function OrderDesk({ role }: { role: "Customer" | "Tailor" }) {
  const [sp, setSp] = useSearchParams();
  const { data, loading, error, reload } = useFetch<{ docs: Booking[] }>("/bookings");
  const [tab, setTab] = useState(sp.get("tab") || "active");
  const tabs = role === "Customer" ? TABS.filter((t) => t.key !== "new") : TABS;
  const list = useMemo(() => (data?.docs ?? []).filter((b) => tabs.find((t) => t.key === tab)!.match(b.status)), [data, tab, tabs]);
  const openId = sp.get("open");
  const selected = data?.docs.find((b) => b._id === openId) || list[0];

  useEffect(() => {
    // If the opened booking isn't in the current tab, switch to "All" so it's visible in the list.
    if (openId && data && !list.some((b) => b._id === openId) && data.docs.some((b) => b._id === openId)) setTab("all");
  }, [openId, data, list]);

  if (loading) return <Spinner label="Loading orders" />;
  if (error) return <Empty title="Orders didn't load" body={error} />;
  if (!data?.docs.length) return role === "Customer"
    ? <Empty title="No orders yet" body="Find a tailor, pick a service and send your first request — it takes about a minute." action={<Link to="/explore" className="gold-grad inline-flex rounded-full px-5 py-2.5 font-semibold text-white">Find a tailor</Link>} />
    : <Empty title="No orders yet" body="Complete your studio profile and price list so customers can find and book you." action={<Link to="/studio/profile" className="gold-grad inline-flex rounded-full px-5 py-2.5 font-semibold text-white">Finish studio profile</Link>} />;

  return (
    <div>
      <div className="scrollbar-thin mb-5 flex gap-2 overflow-x-auto pb-1" role="tablist">
        {tabs.map((t) => {
          const n = data.docs.filter((b) => t.match(b.status)).length;
          return (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => { setTab(t.key); setSp({}, { replace: true }); }}
              className={`shrink-0 rounded-full px-4 py-2 text-sm cursor-pointer ${tab === t.key ? "gold-grad text-white shadow-[0_6px_16px_-8px_rgba(168,132,60,.9)]" : "bg-ivory/70 text-umber ring-1 ring-brass/25 hover:ring-brass/60"}`}>
              {t.label} <span className={tab === t.key ? "text-brass" : "text-umber"}>{n}</span>
            </button>
          );
        })}
      </div>
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <ul className="scrollbar-thin space-y-2 lg:max-h-[75vh] lg:overflow-y-auto lg:pr-1">
          {list.length === 0 && <li className="rounded-2xl border border-dashed border-linen p-6 text-center text-umber">Nothing here right now.</li>}
          {list.map((b) => (
            <li key={b._id}>
              <button onClick={() => { setSp({ open: b._id }, { replace: true }); if (window.innerWidth < 1024) setTimeout(() => document.getElementById("order-detail")?.scrollIntoView({ behavior: "smooth" }), 50); }}
                className={`w-full rounded-2xl border p-4 text-left transition-colors cursor-pointer ${selected?._id === b._id ? "border-gold bg-ivory shadow-[inset_3px_0_0_#A8843C]" : "border-linen bg-ivory/70 hover:border-brass"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-xl leading-tight">{b.service}</p>
                    <p className="text-sm text-umber">{role === "Customer" ? b.tailorName : b.customerName} · {b.code}</p>
                  </div>
                  <StatusPill status={b.status} />
                </div>
                <div className="mt-3"><TapeTracker booking={b} compact /></div>
                <p className="mt-2 text-xs text-umber">{b.dueDate && !["Delivered", "Declined", "Cancelled"].includes(b.status) ? `Due ${date(b.dueDate)} (${relDays(b.dueDate)})` : `Updated ${date(b.updatedAt)}`}</p>
              </button>
            </li>
          ))}
        </ul>
        {selected ? <OrderDetail key={selected._id + selected.updatedAt} b={selected} role={role} onChange={reload} /> : <div />}
      </div>
    </div>
  );
}

function OrderDetail({ b, role, onChange }: { b: Booking; role: "Customer" | "Tailor"; onChange: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [decline, setDecline] = useState(false);
  const [review, setReview] = useState(false);

  const move = async (status: BookingStatus, extra: Record<string, unknown> = {}) => {
    setBusy(status);
    try { await api.patch(`/bookings/${b._id}/status`, { status, ...extra }); toast(`Order marked ${status.toLowerCase()}`); onChange(); return true; }
    catch (e) { toast(errMsg(e), "err"); return false; }
    finally { setBusy(""); }
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy("note");
    try { await api.post(`/bookings/${b._id}/notes`, { note }); setNote(""); onChange(); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(""); }
  };

  const closed = ["Delivered", "Declined", "Cancelled"].includes(b.status);
  const m = Object.entries(b.measurements || {});
  const price = b.quote || b.estimatedPrice;

  const tailorActions: Partial<Record<BookingStatus, React.ReactNode>> = {
    Requested: <><Button onClick={() => setConfirm(true)}>Send quote & confirm</Button><Button variant="danger" onClick={() => setDecline(true)}>Decline</Button></>,
    Confirmed: <Button loading={busy === "Stitching"} onClick={() => move("Stitching")}>Start stitching</Button>,
    Stitching: <><Button loading={busy === "Trial"} onClick={() => move("Trial", { note: "Ready for your trial fitting" })}>Ready for trial</Button><Button variant="line" loading={busy === "Ready"} onClick={() => move("Ready")}>Skip trial, mark ready</Button></>,
    Trial: <><Button loading={busy === "Ready"} onClick={() => move("Ready")}>Alterations done, mark ready</Button><Button variant="line" loading={busy === "Stitching"} onClick={() => move("Stitching", { note: "Making alterations after trial" })}>Back to stitching</Button></>,
    Ready: <Button loading={busy === "Delivered"} onClick={() => move("Delivered")}>Mark delivered</Button>,
  };
  const customerActions: Partial<Record<BookingStatus, React.ReactNode>> = {
    Requested: <Button variant="danger" loading={busy === "Cancelled"} onClick={() => move("Cancelled", { note: "Cancelled by customer" })}>Cancel request</Button>,
    Confirmed: <Button variant="danger" loading={busy === "Cancelled"} onClick={() => move("Cancelled", { note: "Cancelled by customer" })}>Cancel order</Button>,
    Delivered: !b.reviewed ? <Button onClick={() => setReview(true)}>Rate this order</Button> : <span className="text-sm text-sage">You reviewed this order. Thank you!</span>,
  };
  const actions = (role === "Tailor" ? tailorActions : customerActions)[b.status];

  return (
    <article id="order-detail" className="scroll-mt-20 glass !rounded-3xl p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-umber">Order {b.code} · placed {date(b.createdAt, { day: "numeric", month: "short", year: "numeric" })}</p>
          <h2 className="mt-1 text-4xl">{b.service}</h2>
          <p className="text-walnut">
            {role === "Customer" ? <Link to={`/tailors/${b.tailor}`} className="hover:text-gold">{b.tailorName}</Link> : b.customerName}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-umber">{b.quote ? "Quoted" : "Estimate"}</p>
          <p className="font-display text-4xl font-semibold">{price ? inr(price) : "—"}</p>
        </div>
      </div>

      <div className="my-7"><TapeTracker booking={b} /></div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2 text-walnut"><CalendarDays size={16} className="text-gold" /><dt className="sr-only">Due</dt><dd>{b.dueDate ? <>Due <b className="font-medium">{date(b.dueDate, { weekday: "short", day: "numeric", month: "short" })}</b>{!closed && ` (${relDays(b.dueDate)})`}</> : b.preferredDate ? `Preferred first fitting ${date(b.preferredDate)}` : "Date to be confirmed"}</dd></div>
        <div className="flex items-center gap-2 text-walnut"><Shirt size={16} className="text-gold" /><dd>{b.fabric}</dd></div>
        <div className="flex items-center gap-2 text-walnut"><Home size={16} className="text-gold" /><dd>{b.fitting}</dd></div>
        {role === "Tailor" && b.customerPhone && <div className="flex items-center gap-2 text-walnut"><Phone size={16} className="text-gold" /><dd><a className="underline" href={`tel:${b.customerPhone}`}>{b.customerPhone}</a></dd></div>}
      </dl>

      {b.notes && <p className="mt-5 rounded-2xl bg-brass/10 p-4 text-walnut"><span className="mb-1 block text-sm text-umber">Design notes</span>{b.notes}</p>}

      <div className="mt-5">
        <p className="mb-2 flex items-center gap-2 text-sm font-medium text-walnut"><Ruler size={16} className="text-gold" />Measurements {b.measurementLabel && <span className="font-normal text-umber">— {b.measurementLabel}</span>}</p>
        {m.length ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {m.map(([k, v]) => <div key={k} className="rounded-xl border border-linen px-3 py-2"><p className="text-xs text-umber">{k}</p><p className="font-display text-xl">{v}</p></div>)}
          </div>
        ) : <p className="text-sm text-umber">To be taken at the first fitting.</p>}
      </div>

      {actions && <div className="mt-7 flex flex-wrap items-center gap-2 border-t border-linen pt-5">{actions}</div>}

      <section className="mt-7 border-t border-linen pt-5">
        <h3 className="mb-4 flex items-center gap-2 text-2xl"><MessageCircle size={18} className="text-gold" />Updates</h3>
        <ol className="space-y-4">
          {[...b.history].reverse().map((h, i) => (
            <li key={i} className="flex gap-3">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${i === 0 ? "bg-gold" : "bg-linen"}`} />
              <div>
                <p className="text-sm"><b className="font-medium">{h.by === "Tailor" ? b.tailorName.split(" ")[0] : h.by === "Customer" ? b.customerName.split(" ")[0] : "The Atelier"}</b> <span className="text-umber">· {h.status} · {dateTime(h.at)}</span></p>
                {h.note && <p className="text-walnut">{h.note}</p>}
              </div>
            </li>
          ))}
        </ol>
        {!closed && (
          <form onSubmit={send} className="mt-5 flex gap-2">
            <input className="field rounded-full" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={role === "Tailor" ? "Send an update to the customer" : `Message ${b.tailorName.split(" ")[0]}`} aria-label="Message" />
            <Button loading={busy === "note"} aria-label="Send"><Send size={16} /></Button>
          </form>
        )}
      </section>

      {confirm && <ConfirmModal b={b} onClose={() => setConfirm(false)} onDone={async (q, d, n) => { if (await move("Confirmed", { quote: q, dueDate: d, note: n })) setConfirm(false); }} busy={busy === "Confirmed"} />}
      {decline && <DeclineModal onClose={() => setDecline(false)} busy={busy === "Declined"} onDone={async (n) => { if (await move("Declined", { note: n })) setDecline(false); }} />}
      {review && <ReviewModal b={b} onClose={() => setReview(false)} onDone={() => { setReview(false); onChange(); }} />}
    </article>
  );
}

function ConfirmModal({ b, onClose, onDone, busy }: { b: Booking; onClose: () => void; onDone: (q: number, d: string, n: string) => void; busy: boolean }) {
  const [q, setQ] = useState(String(b.estimatedPrice || ""));
  const [d, setD] = useState(new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10));
  const [n, setN] = useState("");
  return (
    <Modal open onClose={onClose} title="Confirm this order">
      <form onSubmit={(e) => { e.preventDefault(); onDone(Number(q), d, n); }} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Your quote (₹)" hint={b.estimatedPrice ? `Listed from ${inr(b.estimatedPrice)}` : undefined}><input className="field" type="number" min={1} required value={q} onChange={(e) => setQ(e.target.value)} /></Field>
          <Field label="Delivery date"><input className="field" type="date" required min={new Date().toISOString().slice(0, 10)} value={d} onChange={(e) => setD(e.target.value)} /></Field>
        </div>
        <Field label="Message to customer (optional)"><input className="field" value={n} onChange={(e) => setN(e.target.value)} placeholder="See you Saturday for measurements" /></Field>
        <Button size="lg" className="w-full" loading={busy}>Confirm order</Button>
      </form>
    </Modal>
  );
}

function DeclineModal({ onClose, onDone, busy }: { onClose: () => void; onDone: (n: string) => void; busy: boolean }) {
  const [n, setN] = useState("Fully booked for those dates, sorry!");
  return (
    <Modal open onClose={onClose} title="Decline this request">
      <form onSubmit={(e) => { e.preventDefault(); onDone(n); }} className="space-y-4">
        <Field label="Let the customer know why"><textarea className="field min-h-20" value={n} onChange={(e) => setN(e.target.value)} /></Field>
        <Button variant="danger" size="lg" className="w-full" loading={busy}>Decline request</Button>
      </form>
    </Modal>
  );
}

function ReviewModal({ b, onClose, onDone }: { b: Booking; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [star, setStar] = useState(5);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { await api.post("/reviews", { tailorId: b.tailor, star, review: text }); toast("Review published"); onDone(); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={`How was your ${b.service.toLowerCase()}?`}>
      <form onSubmit={submit} className="space-y-4">
        {err && <p role="alert" className="rounded-xl bg-sindoor/8 px-4 py-3 text-sm text-sindoor">{err}</p>}
        <StarInput value={star} onChange={setStar} />
        <Field label="Your review" hint="Fit, finishing, timeliness — what should others know?"><textarea className="field min-h-28" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} /></Field>
        <Button size="lg" className="w-full" loading={busy}>Publish review</Button>
      </form>
    </Modal>
  );
}
