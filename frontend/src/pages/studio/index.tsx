import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, Camera, CornerDownRight, ImagePlus, Plus, ScanLine, Trash2, X } from "lucide-react";
import { AppPage, HeroBanner } from "../../components/Layout";
import { OrderDesk } from "../../components/OrderDesk";
import { Bars } from "../../components/Bars";
import { Button, Empty, Field, Monogram, Panel, Spinner, Stars, StatusPill, useToast } from "../../components/ui";
import { useFetch } from "../../lib/useFetch";
import { api, errMsg, mediaUrl } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { ago, date, inr, inrShort, relDays } from "../../lib/format";
import type { Booking, Review, Service, Summary, Tailor } from "../../lib/types";

function completeness(t?: Tailor) {
  if (!t) return { pct: 0, missing: [] as string[] };
  const checks: [boolean, string][] = [
    [!!t.city, "city"], [!!t.specialty, "speciality"], [t.services.length > 0, "price list"], [!!t.bio, "about your studio"],
    [!!t.profilepic, "profile photo"], [t.portfolio.length > 0, "portfolio photos"], [t.kycStatus !== "None", "KYC"],
  ];
  const missing = checks.filter(([ok]) => !ok).map(([, l]) => l);
  return { pct: Math.round(((checks.length - missing.length) / checks.length) * 100), missing };
}

export function StudioHome() {
  const { user } = useAuth();
  const me = useFetch<{ doc: Tailor }>("/tailor/me").data?.doc;
  const s = useFetch<Summary>("/bookings/summary").data;
  const reqs = useFetch<{ docs: Booking[] }>("/bookings?status=Requested").data?.docs;
  const reviews = useFetch<{ docs: Review[] }>("/tailor/reviews").data?.docs ?? [];
  const c = completeness(me);
  const first = (me?.name || user?.name || "").split(" ")[0];

  return (
    <AppPage>
      <HeroBanner
        eyebrow="Your studio"
        title={`Welcome back, ${first}`}
        subtitle={s ? (s.requested ? `${s.requested} new ${s.requested === 1 ? "request is" : "requests are"} waiting for your quote.` : "No new requests. You're all caught up.") : "\u00a0"}
        stats={[{ value: s?.active ?? "–", label: "Active Orders" }, { value: s?.delivered ?? "–", label: "Delivered" }, { value: me?.reviewCount ? me.rating.toFixed(1) : "New", label: "Rating" }]}
        action={<div className="flex flex-wrap items-center gap-2">
          {me?.verified && <span className="inline-flex items-center gap-1 rounded-full bg-sage/25 px-3 py-1 text-sm font-semibold text-[#CFE5D3] ring-1 ring-sage/50">✓ Verified studio</span>}
          {me && <Link to={`/tailors/${me._id}`} className="inline-flex rounded-full border border-brass/40 px-4 py-2 text-[0.98rem] text-[#E6D6B2] hover:border-brass hover:text-brass">View public page</Link>}
        </div>}
      />

      {me && c.pct < 100 && (
        <div className="glass mb-6 flex flex-wrap items-center gap-4 p-5">
          <AlertTriangle className="text-gold" />
          <div className="flex-1">
            <p className="font-medium">Your studio profile is {c.pct}% complete</p>
            <p className="text-sm text-umber">Add your {c.missing.slice(0, 3).join(", ")}{c.missing.length > 3 ? " and more" : ""} to rank higher in search.</p>
            <div className="mt-2 h-1.5 max-w-sm overflow-hidden rounded-full bg-linen"><div className="h-full bg-gold" style={{ width: `${c.pct}%` }} /></div>
          </div>
          <Link to="/studio/profile" className="gold-grad rounded-full px-4 py-2 text-sm font-semibold text-white">Complete profile</Link>
        </div>
      )}

      <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["Earned this month", s ? inr(s.monthValue) : "—", s ? `${inr(s.lifetimeValue)} all time` : ""],
          ["In the pipeline", s ? inr(s.pipelineValue) : "—", s ? `${s.active} active orders` : ""],
          ["Clients served", s?.uniqueClients ?? "—", s ? `${s.delivered} orders delivered` : ""],
          ["Rating", me?.reviewCount ? me.rating.toFixed(1) : "New", me ? `${me.reviewCount} reviews` : ""],
        ].map(([k, v, sub]) => (
          <div key={k as string} className="glass lift p-5">
            <dt className="text-sm text-umber">{k}</dt>
            <dd className="mt-1 font-display text-4xl">{v}</dd>
            <dd className="text-xs text-umber">{sub}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Earnings, last 6 months">
          {s ? <Bars data={s.months.map((m) => ({ label: m.month, values: [m.value] }))} series={[{ name: "Delivered value", color: "#A8843C" }]} format={inrShort} /> : <Spinner />}
          <p className="mt-3 text-xs text-umber">Value of orders delivered each month, before the {8}% platform fee.</p>
        </Panel>
        <Panel title="New requests" action={<Link to="/studio/orders?tab=new" className="text-sm text-gold">Open desk</Link>}>
          {!reqs ? <Spinner /> : reqs.length === 0 ? <p className="text-umber">No pending requests.</p> : (
            <ul className="divide-y divide-linen">
              {reqs.slice(0, 5).map((b) => (
                <li key={b._id} className="flex items-center justify-between gap-3 py-3">
                  <div><p className="font-medium">{b.service}</p><p className="text-sm text-umber">{b.customerName} · {ago(b.createdAt)}</p></div>
                  <Link to={`/studio/orders?open=${b._id}`} className="gold-grad rounded-full px-3.5 py-1.5 text-sm font-semibold text-white">Quote</Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Due soon">
          {!s ? <Spinner /> : s.upcoming.length === 0 ? <p className="text-umber">Nothing due — confirmed orders with dates appear here.</p> : (
            <ul className="divide-y divide-linen">
              {s.upcoming.map((u) => (
                <li key={u._id}><Link to={`/studio/orders?open=${u._id}`} className="flex items-center justify-between gap-3 py-3">
                  <div><p className="font-medium">{u.service} <span className="font-normal text-umber">for {u.name}</span></p><p className={`text-sm ${new Date(u.dueDate) < new Date() ? "text-sindoor" : "text-umber"}`}>{date(u.dueDate)} · {relDays(u.dueDate)}</p></div>
                  <StatusPill status={u.status} />
                </Link></li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Latest reviews" action={<Link to="/studio/reviews" className="text-sm text-gold">All reviews</Link>}>
          {reviews.length === 0 ? <p className="text-umber">Reviews from delivered orders show up here.</p> : (
            <ul className="space-y-4">{reviews.slice(0, 3).map((r) => <li key={r._id}><div className="flex items-center gap-2"><Stars value={r.star} size={13} /><span className="text-sm text-umber">{r.customerName}</span></div><p className="mt-1 text-walnut">{r.review}</p></li>)}</ul>
          )}
        </Panel>
      </div>
    </AppPage>
  );
}

export function StudioOrders() {
  return <AppPage title="Order desk" subtitle="Quote new requests and move each order along as you work."><OrderDesk role="Tailor" /></AppPage>;
}

export function StudioReviews() {
  const toast = useToast();
  const { data, loading, reload } = useFetch<{ docs: Review[]; rating: number; reviewCount: number }>("/tailor/reviews");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const reply = async (id: string) => {
    try { await api.post(`/tailor/reviews/${id}/reply`, { reply: drafts[id] }); toast("Reply posted"); setDrafts({ ...drafts, [id]: "" }); reload(); }
    catch (e) { toast(errMsg(e), "err"); }
  };
  return (
    <AppPage title="Reviews" subtitle={data ? `${data.rating ? data.rating.toFixed(1) : "No"} average from ${data.reviewCount} verified orders` : undefined}>
      {loading ? <Spinner /> : !data?.docs.length ? <Empty title="No reviews yet" body="Customers can review you once an order is marked delivered." /> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.docs.map((r) => (
            <li key={r._id} className="glass p-5">
              <div className="flex items-center justify-between"><p className="font-medium">{r.customerName}</p><span className="text-sm text-umber">{ago(r.createdAt)}</span></div>
              <div className="mt-1 flex items-center gap-2 text-sm text-umber"><Stars value={r.star} size={13} />{r.service}</div>
              <p className="mt-2 text-walnut">{r.review}</p>
              {r.reply ? <p className="mt-3 flex gap-2 rounded-xl bg-brass/10 p-3 text-sm"><CornerDownRight size={15} className="mt-0.5 text-gold" />{r.reply}</p> : (
                <div className="mt-3 flex gap-2">
                  <input className="field rounded-full text-sm" placeholder="Write a public reply" value={drafts[r._id] || ""} onChange={(e) => setDrafts({ ...drafts, [r._id]: e.target.value })} aria-label="Reply" />
                  <Button size="sm" variant="line" disabled={!drafts[r._id]?.trim()} onClick={() => reply(r._id)}>Reply</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </AppPage>
  );
}

/* ───────── Studio profile editor ───────── */
export function StudioProfile() {
  const toast = useToast();
  const [sp] = useSearchParams();
  const { user, signIn } = useAuth();
  const { data, loading, setData } = useFetch<{ doc: Tailor }>("/tailor/me");
  const [f, setF] = useState<Record<string, string>>({});
  const [services, setServices] = useState<Service[]>([]);
  const [flags, setFlags] = useState({ homeVisit: false, acceptingOrders: true });
  const [pic, setPic] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState<File[]>([]);
  const [remove, setRemove] = useState<string[]>([]);
  const [aadhar, setAadhar] = useState<File | null>(null);
  const [aadharNo, setAadharNo] = useState("");
  const [ocr, setOcr] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data) return;
    const t = data.doc;
    setF({ name: t.name, contact: t.contact || "", city: t.city, category: t.category, specialty: t.specialty, since: t.since, worktype: t.worktype, shopAddress: t.shopAddress || "", bio: t.bio || "", languages: t.languages.join(", "), social: t.social || "", dob: t.dob || "", gender: t.gender || "" });
    setServices(t.services.length ? t.services : [{ name: "", price: 0, days: 5 }]);
    setFlags({ homeVisit: t.homeVisit, acceptingOrders: t.acceptingOrders });
  }, [data]);

  if (loading || !data) return <AppPage title="Studio profile"><Spinner /></AppPage>;
  const t = data.doc;
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const runOcr = async (file: File) => {
    setAadhar(file);
    if (!file.type.startsWith("image/")) return;
    setOcr(true);
    const fd = new FormData(); fd.append("aadharcard", file);
    try {
      const r = await api.post("/tailor/extract-aadhaar", fd, { timeout: 90000 });
      if (r.data.aadhaarno) setAadharNo(r.data.aadhaarno);
      setF((x) => ({ ...x, dob: r.data.dob || x.dob, gender: r.data.gender || x.gender }));
      toast(r.data.aadhaarno ? "Details read from your card — please check them" : "Couldn't read the number; type it in below");
    } catch (e) { toast(errMsg(e, "OCR failed — type the number in manually"), "err"); } finally { setOcr(false); }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => fd.append(k, v ?? ""));
    fd.append("services", JSON.stringify(services.filter((s) => s.name.trim())));
    fd.append("homeVisit", String(flags.homeVisit));
    fd.append("acceptingOrders", String(flags.acceptingOrders));
    if (pic) fd.append("profilepic", pic);
    portfolio.forEach((p) => fd.append("portfolio", p));
    remove.forEach((r) => fd.append("removePortfolio", r));
    if (aadhar) fd.append("aadharcard", aadhar);
    if (aadharNo) fd.append("aadharno", aadharNo);
    try {
      const r = await api.put("/tailor/me", fd, { timeout: 60000 });
      setData({ doc: r.data.doc }); setPortfolio([]); setRemove([]); setPic(null); setAadhar(null); setAadharNo("");
      if (user) signIn(localStorage.getItem("atelier.token")!, { ...user, name: r.data.doc.name });
      toast("Studio profile saved");
    } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };

  const kycTone = { None: "text-umber", Pending: "text-gold", Verified: "text-sage", Rejected: "text-sindoor" }[t.kycStatus];
  const gallery = t.portfolio.filter((p) => !remove.includes(p));

  return (
    <AppPage title="Studio profile" subtitle={sp.get("welcome") ? "Welcome! Set up your studio so customers can find and book you." : "This is what customers see when they find you."}
      actions={<Button size="lg" onClick={save} loading={busy}>Save changes</Button>}>
      <form onSubmit={save} className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel title="Studio basics">
            <div className="mb-5 flex items-center gap-4">
              {pic ? <img src={URL.createObjectURL(pic)} alt="" className="h-20 w-20 rounded-full object-cover" /> : <Monogram name={f.name || t.name} src={t.profilepic} size={80} />}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-linen px-4 py-2 text-sm hover:border-brass"><Camera size={16} />Upload photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => setPic(e.target.files?.[0] || null)} /></label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Studio or display name"><input className="field" value={f.name || ""} onChange={set("name")} required /></Field>
              <Field label="Mobile" hint="Shared with customers only after they book"><input className="field" inputMode="numeric" maxLength={10} value={f.contact || ""} onChange={set("contact")} /></Field>
              <Field label="Speciality" hint="Shown under your name, e.g. Bridal & ethnic wear"><input className="field" value={f.specialty || ""} onChange={set("specialty")} /></Field>
              <Field label="Stitching for">
                <select className="field" value={f.category || ""} onChange={set("category")}><option value="">Choose</option><option>Men</option><option>Women</option><option>Kids</option><option>Unisex</option></select>
              </Field>
              <Field label="Work setup">
                <select className="field" value={f.worktype || ""} onChange={set("worktype")}><option value="">Choose</option><option>Boutique</option><option>Shop</option><option>Home studio</option><option>Freelance</option></select>
              </Field>
              <Field label="Stitching since (year)"><input className="field" inputMode="numeric" maxLength={4} value={f.since || ""} onChange={set("since")} placeholder="2010" /></Field>
              <Field label="Studio address" className="sm:col-span-2"><input className="field" value={f.shopAddress || ""} onChange={set("shopAddress")} placeholder="Shop 14, Leela Bhawan" /></Field>
              <Field label="City"><input className="field" value={f.city || ""} onChange={set("city")} /></Field>
              <Field label="Languages" hint="Separate with commas"><input className="field" value={f.languages || ""} onChange={set("languages")} placeholder="Punjabi, Hindi" /></Field>
              <Field label="About your studio" className="sm:col-span-2"><textarea className="field min-h-24" maxLength={400} value={f.bio || ""} onChange={set("bio")} placeholder="What you're known for, who you love stitching for…" /></Field>
              <Field label="Instagram or website" className="sm:col-span-2"><input className="field" type="url" value={f.social || ""} onChange={set("social")} placeholder="https://instagram.com/yourstudio" /></Field>
            </div>
          </Panel>

          <Panel title="Price list" action={<Button type="button" variant="line" size="sm" onClick={() => setServices([...services, { name: "", price: 0, days: 5 }])}><Plus size={15} />Add service</Button>}>
            <p className="-mt-2 mb-4 text-sm text-umber">Customers see these as starting prices. You confirm the final quote on each order.</p>
            <div className="space-y-2">
              <div className="hidden grid-cols-[1fr_120px_110px_36px] gap-2 px-1 text-xs text-umber sm:grid"><span>Service</span><span>From (₹)</span><span>Days</span><span /></div>
              {services.map((s, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_36px] gap-2 sm:grid-cols-[1fr_120px_110px_36px]">
                  <input className="field col-span-3 sm:col-span-1" value={s.name} placeholder="e.g. Sherwani" aria-label="Service name" onChange={(e) => setServices(services.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
                  <input className="field" type="number" min={0} value={s.price || ""} placeholder="1500" aria-label="Price" onChange={(e) => setServices(services.map((x, j) => j === i ? { ...x, price: Number(e.target.value) } : x))} />
                  <input className="field" type="number" min={1} value={s.days || ""} aria-label="Days" onChange={(e) => setServices(services.map((x, j) => j === i ? { ...x, days: Number(e.target.value) } : x))} />
                  <button type="button" onClick={() => setServices(services.filter((_, j) => j !== i))} className="flex items-center justify-center rounded-lg text-umber hover:bg-linen/60 cursor-pointer" aria-label="Remove service"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Portfolio">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {gallery.map((p) => (
                <div key={p} className="group relative aspect-square overflow-hidden rounded-xl">
                  <img src={mediaUrl(p)} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setRemove([...remove, p])} className="absolute right-1.5 top-1.5 rounded-full bg-espresso/70 p-1 text-ivory cursor-pointer" aria-label="Remove photo"><X size={14} /></button>
                </div>
              ))}
              {portfolio.map((p, i) => <img key={i} src={URL.createObjectURL(p)} alt="" className="aspect-square rounded-xl object-cover opacity-80 ring-2 ring-brass" />)}
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-brass text-sm text-umber hover:bg-linen/30">
                <ImagePlus size={22} className="text-gold" />Add photos
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => setPortfolio([...portfolio, ...Array.from(e.target.files || [])].slice(0, 8))} />
              </label>
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Availability">
            <label className="flex cursor-pointer items-center justify-between gap-3 py-2"><span>Accepting new orders</span><input type="checkbox" className="h-5 w-5 accent-[#A8843C]" checked={flags.acceptingOrders} onChange={(e) => setFlags({ ...flags, acceptingOrders: e.target.checked })} /></label>
            <label className="flex cursor-pointer items-center justify-between gap-3 py-2"><span>I offer home fittings</span><input type="checkbox" className="h-5 w-5 accent-[#A8843C]" checked={flags.homeVisit} onChange={(e) => setFlags({ ...flags, homeVisit: e.target.checked })} /></label>
          </Panel>

          <Panel title="Verification">
            <p className={`font-medium ${kycTone}`}>{{ None: "Not started", Pending: "Under review", Verified: "Verified", Rejected: "Rejected — please re-upload" }[t.kycStatus]}</p>
            {t.aadharMasked && <p className="text-sm text-umber">Aadhaar on file: {t.aadharMasked}</p>}
            <p className="mt-2 text-sm text-umber">Verified studios get a badge and rank higher. We keep only the last four digits of your Aadhaar.</p>
            {t.kycStatus !== "Verified" && (
              <div className="mt-4 space-y-3">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-brass p-3 text-sm hover:bg-linen/30">
                  <ScanLine className="text-gold" />
                  <span className="flex-1">{aadhar ? aadhar.name : "Upload Aadhaar (front)"}<span className="block text-xs text-umber">We'll read the details for you</span></span>
                  <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && runOcr(e.target.files[0])} />
                </label>
                {ocr && <p className="text-sm text-umber">Reading your card…</p>}
                <Field label="Aadhaar number"><input className="field" inputMode="numeric" maxLength={14} value={aadharNo} onChange={(e) => setAadharNo(e.target.value.replace(/[^\d ]/g, ""))} placeholder="XXXX XXXX XXXX" /></Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Date of birth"><input className="field" type="date" value={f.dob || ""} onChange={set("dob")} /></Field>
                  <Field label="Gender"><select className="field" value={f.gender || ""} onChange={set("gender")}><option value="">—</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
                </div>
              </div>
            )}
          </Panel>
          <Button size="lg" className="w-full" loading={busy}>Save changes</Button>
        </div>
      </form>
    </AppPage>
  );
}
