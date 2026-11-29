import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Heart, Home, Languages, MapPin, Phone, Clock, Scissors, CornerDownRight } from "lucide-react";
import { Nav, Footer } from "../components/Layout";
import { Button, Empty, Field, Modal, Monogram, Spinner, Stars, Swatch, Verified, useToast } from "../components/ui";
import { useFetch } from "../lib/useFetch";
import { api, errMsg, mediaUrl } from "../lib/api";
import { useAuth } from "../lib/auth";
import { ago, inr, years } from "../lib/format";
import type { Measurement, Review, Tailor } from "../lib/types";

export default function TailorProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const { data, loading, error } = useFetch<{ doc: Tailor; reviews: Review[]; distribution: { star: number; count: number }[]; canContact: boolean }>(`/tailors/${id}`);
  const saved = useFetch<{ docs: Tailor[] }>(user?.utype === "Customer" ? "/customer/saved" : null);
  const [booking, setBooking] = useState<string | null>(null);

  if (loading) return <div className="weave min-h-screen"><Nav /><Spinner /></div>;
  if (error || !data) return <div className="weave min-h-screen"><Nav /><div className="mx-auto max-w-3xl p-10"><Empty title="This studio isn't available" body={error} action={<Link to="/explore" className="text-gold">Browse other tailors</Link>} /></div></div>;

  const t = data.doc;
  const yrs = years(t.since);
  const isSaved = !!saved.data?.docs.some((s) => s._id === t._id);
  const maxCount = Math.max(1, ...data.distribution.map((d) => d.count));

  const book = (svc?: string) => {
    if (!user) return nav(`/login?next=/tailors/${t._id}`);
    if (user.utype !== "Customer") return toast("Bookings are made from a customer account", "err");
    setBooking(svc || t.services[0]?.name || "");
  };
  const toggleSave = async () => {
    if (!user) return nav(`/login?next=/tailors/${t._id}`);
    try { const r = await api.post(`/customer/saved/${t._id}`); saved.reload(); toast(r.data.saved ? "Saved to your tailors" : "Removed from saved"); }
    catch (e) { toast(errMsg(e), "err"); }
  };

  return (
    <div className="weave min-h-screen">
      <Nav />
      <div className="mx-auto max-w-7xl px-5 pt-6 md:px-8">
        <div className="grid h-44 grid-cols-4 gap-2 overflow-hidden rounded-3xl md:h-60 [&>*:only-child]:col-span-4">
          {(t.portfolio.length ? t.portfolio.slice(0, 3) : t.services.slice(0, 3).map((s) => s.name)).map((p, i) => (
            t.portfolio.length
              ? <img key={p} src={mediaUrl(p)} alt="" className={`h-full w-full object-cover ${i === 0 ? "col-span-2" : ""}`} />
              : <Swatch key={p} seed={t._id + p} label={p} className={`h-full ${i === 0 ? "col-span-2" : ""}`} />
          ))}
        </div>
      </div>

      <main className="mx-auto grid max-w-7xl gap-10 px-5 pb-20 md:px-8 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="relative z-10 -mt-12 flex items-end gap-4">
            <Monogram name={t.name} src={t.profilepic} size={104} className="ring-[6px] ring-muslin" />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <h1 className="text-5xl">{t.name}</h1>
            {t.verified && <Verified />}
          </div>
          <p className="mt-1 text-lg text-walnut">{t.specialty}</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-walnut">
            {t.reviewCount > 0 && <span className="inline-flex items-center gap-1.5"><Stars value={t.rating} /><b className="font-medium">{t.rating.toFixed(1)}</b><span className="text-umber">{t.reviewCount} reviews</span></span>}
            <span className="inline-flex items-center gap-1.5"><MapPin size={16} className="text-gold" />{t.shopAddress ? `${t.shopAddress}, ` : ""}{t.city}</span>
            {yrs > 0 && <span className="inline-flex items-center gap-1.5"><Scissors size={16} className="text-gold" />{yrs} years at the table</span>}
            {t.languages.length > 0 && <span className="inline-flex items-center gap-1.5"><Languages size={16} className="text-gold" />{t.languages.join(", ")}</span>}
            {t.homeVisit && <span className="inline-flex items-center gap-1.5"><Home size={16} className="text-gold" />Home fittings</span>}
          </div>
          {t.bio && <p className="mt-6 max-w-2xl font-display text-2xl leading-snug text-ink">{t.bio}</p>}

          <section className="mt-12">
            <h2 className="text-4xl">Price list</h2>
            <p className="mt-1 text-sm text-umber">Starting prices. Your tailor confirms the final quote after seeing the design and fabric.</p>
            {t.services.length === 0 ? <p className="mt-4 text-umber">This studio hasn't published prices yet.</p> : (
              <ul className="mt-5 divide-y divide-linen overflow-hidden glass">
                {t.services.map((s) => (
                  <li key={s.name} className="flex items-center gap-4 px-5 py-4">
                    <div className="flex-1">
                      <p className="font-display text-2xl">{s.name}</p>
                      <p className="inline-flex items-center gap-1 text-sm text-umber"><Clock size={13} />Ready in about {s.days} {s.days === 1 ? "day" : "days"}</p>
                    </div>
                    <p className="font-display text-2xl font-semibold">{inr(s.price)}</p>
                    <Button size="sm" variant="line" onClick={() => book(s.name)} disabled={!t.acceptingOrders}>Book</Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-12">
            <h2 className="text-4xl">Reviews</h2>
            {data.reviews.length === 0 ? <p className="mt-3 text-umber">No reviews yet. Reviews appear here once orders are delivered.</p> : (
              <div className="mt-5 grid gap-8 md:grid-cols-[220px_1fr]">
                <div>
                  <p className="font-display text-6xl">{t.rating.toFixed(1)}</p>
                  <Stars value={t.rating} size={16} />
                  <p className="mt-1 text-sm text-umber">{t.reviewCount} verified orders</p>
                  <div className="mt-4 space-y-1.5">
                    {data.distribution.map((d) => (
                      <div key={d.star} className="flex items-center gap-2 text-sm">
                        <span className="w-3 text-umber">{d.star}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-linen"><div className="h-full rounded-full bg-brass" style={{ width: `${(d.count / maxCount) * 100}%` }} /></div>
                        <span className="w-5 text-right text-umber">{d.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <ul className="space-y-6">
                  {data.reviews.map((r) => (
                    <li key={r._id} className="border-b border-linen pb-6 last:border-0">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium">{r.customerName}</p>
                        <span className="text-sm text-umber">{ago(r.createdAt)}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-sm text-umber"><Stars value={r.star} size={13} />{r.service}{r.verifiedOrder && <span className="text-sage">Verified order</span>}</div>
                      <p className="mt-2 text-walnut">{r.review}</p>
                      {r.reply && <p className="mt-3 flex gap-2 rounded-xl bg-ivory p-3 text-sm text-walnut"><CornerDownRight size={15} className="mt-0.5 shrink-0 text-gold" /><span><b className="font-medium">{t.name.split(" ")[0]}:</b> {r.reply}</span></p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        <aside className="lg:pt-8">
          <div className="seam sticky top-24 rounded-3xl bg-ivory p-6">
            {t.startingPrice > 0 && <p className="text-umber">Stitching from <span className="block font-display text-4xl font-semibold text-ink">{inr(t.startingPrice)}</span></p>}
            <div className="mt-5 grid grid-cols-2 gap-3 text-center text-sm">
              <div className="rounded-xl bg-brass/10 py-3"><p className="font-display text-2xl">{t.ordersCompleted}</p><p className="text-umber">orders delivered</p></div>
              <div className="rounded-xl bg-brass/10 py-3"><p className="font-display text-2xl">{t.worktype || "Studio"}</p><p className="text-umber">work setup</p></div>
            </div>
            {t.acceptingOrders ? <Button size="lg" className="mt-5 w-full" onClick={() => book()}>Request a booking</Button>
              : <p className="mt-5 rounded-xl bg-brass/10 p-3 text-center text-sm text-walnut">Not taking new orders right now</p>}
            <Button variant="line" className="mt-2 w-full" onClick={toggleSave}><Heart size={16} className={isSaved ? "fill-sindoor text-sindoor" : ""} />{isSaved ? "Saved" : "Save tailor"}</Button>
            {t.contact && (
              <p className="mt-5 flex items-center gap-2 text-sm text-walnut"><Phone size={15} className="text-gold" />
                {data.canContact ? <a href={`tel:${t.contact}`} className="font-medium underline">{t.contact}</a> : <span>{t.contact} <span className="text-umber">· shown after you book</span></span>}
              </p>
            )}
          </div>
        </aside>
      </main>
      <Footer />
      {booking !== null && <BookingModal tailor={t} initial={booking} onClose={() => setBooking(null)} />}
    </div>
  );
}

function BookingModal({ tailor, initial, onClose }: { tailor: Tailor; initial: string; onClose: () => void }) {
  const nav = useNavigate();
  const toast = useToast();
  const ms = useFetch<{ docs: Measurement[] }>("/customer/measurements").data?.docs ?? [];
  const [f, setF] = useState({ service: initial, fabric: "Own fabric", fitting: "Visit studio", preferredDate: "", measurementId: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const svc = tailor.services.find((s) => s.name === f.service);
  const minDate = new Date(Date.now() + 864e5).toISOString().slice(0, 10);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const r = await api.post("/bookings", { ...f, tailorId: tailor._id });
      toast(`Request sent to ${tailor.name}`);
      nav(`/me/orders?open=${r.data.doc._id}`);
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  const radio = (k: "fabric" | "fitting", v: string, disabled = false) => (
    <label className={`flex-1 cursor-pointer rounded-xl border px-3 py-2.5 text-sm ${f[k] === v ? "border-gold bg-gold/8 text-ink" : "border-linen text-walnut"} ${disabled ? "cursor-not-allowed opacity-40" : ""}`}>
      <input type="radio" className="sr-only" name={k} checked={f[k] === v} disabled={disabled} onChange={() => setF({ ...f, [k]: v })} />{v}
    </label>
  );

  return (
    <Modal open onClose={onClose} title={`Book ${tailor.name.split(" ")[0]}`} wide>
      <form onSubmit={submit} className="space-y-5">
        {err && <p role="alert" className="rounded-xl bg-sindoor/8 px-4 py-3 text-sm text-sindoor">{err}</p>}
        <Field label="What should be stitched?">
          <select className="field" value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })}>
            {tailor.services.map((s) => <option key={s.name} value={s.name}>{s.name} — from {inr(s.price)}</option>)}
          </select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><p className="mb-1.5 text-sm font-medium text-walnut">Fabric</p><div className="flex gap-2">{radio("fabric", "Own fabric")}{radio("fabric", "Tailor sources fabric")}</div></div>
          <div><p className="mb-1.5 text-sm font-medium text-walnut">Fitting</p><div className="flex gap-2">{radio("fitting", "Visit studio")}{radio("fitting", "Home visit", !tailor.homeVisit)}</div></div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Measurements" hint={ms.length ? undefined : "Save a measurement profile to reuse it for every order."}>
            <select className="field" value={f.measurementId} onChange={(e) => setF({ ...f, measurementId: e.target.value })}>
              <option value="">Tailor will measure me</option>
              {ms.map((m) => <option key={m._id} value={m._id}>{m.label}</option>)}
            </select>
          </Field>
          <Field label="First fitting or drop-off"><input type="date" min={minDate} className="field" value={f.preferredDate} onChange={(e) => setF({ ...f, preferredDate: e.target.value })} /></Field>
        </div>
        <Field label="Design notes" hint="Neckline, sleeves, references, deadlines — anything that helps.">
          <textarea className="field min-h-24" maxLength={1000} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Boat neck, elbow sleeves, need it before 14 Dec" />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brass/10 p-4">
          <div className="text-sm text-walnut">
            Estimated <b className="font-display text-2xl font-semibold text-ink">{svc ? inr(svc.price) : "—"}</b>
            <p className="text-umber">No payment now — you'll confirm once {tailor.name.split(" ")[0]} sends a quote.</p>
          </div>
          <Button size="lg" loading={busy}>Send request</Button>
        </div>
      </form>
    </Modal>
  );
}
