import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, Camera, Search, Package, Ruler, User } from "lucide-react";
import { AppPage, HeroBanner } from "../../components/Layout";
import { OrderDesk } from "../../components/OrderDesk";
import { TapeTracker } from "../../components/Tape";
import { TailorCard } from "../../components/TailorCard";
import { Button, Empty, Field, Modal, Monogram, Panel, Spinner, StatusPill, useToast } from "../../components/ui";
import { useFetch } from "../../lib/useFetch";
import { api, errMsg } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { date, inr, relDays } from "../../lib/format";
import type { Booking, Measurement, Summary, Tailor } from "../../lib/types";

export function CustomerHome() {
  const { user } = useAuth();
  const s = useFetch<Summary>("/bookings/summary").data;
  const bookings = useFetch<{ docs: Booking[] }>("/bookings").data?.docs;
  const saved = useFetch<{ docs: Tailor[] }>("/customer/saved").data?.docs ?? [];
  const recs = useFetch<{ docs: Tailor[] }>("/tailors?limit=3&sort=rating").data?.docs ?? [];
  const first = (user?.name || "there").split(" ")[0];

  const active = (bookings ?? []).filter((b) => !["Delivered", "Declined", "Cancelled"].includes(b.status));
  const toReview = (bookings ?? []).filter((b) => b.status === "Delivered" && !b.reviewed);

  return (
    <AppPage>
      <HeroBanner
        eyebrow="Your bespoke journey"
        title={`Good to see you, ${first}`}
        subtitle={s ? (s.active ? `You have ${s.active} ${s.active === 1 ? "order" : "orders"} in the workshop${s.upcoming[0] ? `, the next one is due ${relDays(s.upcoming[0].dueDate)}` : ""}.` : "Nothing in the workshop right now. Ready for something new?") : "\u00a0"}
        stats={[{ value: s?.total ?? "–", label: "Orders" }, { value: s?.delivered ?? "–", label: "Completed" }, { value: saved.length, label: "Saved Tailors" }]}
        action={<Link to="/explore" className="gold-grad inline-flex rounded-full px-6 py-2.5 font-semibold tracking-[0.03em] text-white transition-transform hover:scale-[1.03]">Book a tailor</Link>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="In the workshop" action={<Link to="/me/orders" className="text-sm text-gold">All orders</Link>}>
          {!bookings ? <Spinner /> : active.length === 0 ? (
            <Empty title="No active orders" body="When you book a tailor, you'll follow every stage here." action={<Link to="/explore" className="text-gold">Find a tailor</Link>} />
          ) : (
            <ul className="space-y-5">
              {active.slice(0, 4).map((b) => (
                <li key={b._id}>
                  <Link to={`/me/orders?open=${b._id}`} className="block rounded-2xl border border-linen p-4 hover:border-brass">
                    <div className="flex items-start justify-between gap-3">
                      <div><p className="font-display text-2xl">{b.service}</p><p className="text-sm text-umber">{b.tailorName}</p></div>
                      <div className="text-right"><StatusPill status={b.status} />{b.dueDate && <p className="mt-1 text-xs text-umber">Due {date(b.dueDate)}</p>}</div>
                    </div>
                    <div className="mt-4"><TapeTracker booking={b} /></div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          {toReview.length > 0 && (
            <Panel title="Rate your fit">
              <ul className="space-y-3">
                {toReview.slice(0, 3).map((b) => (
                  <li key={b._id} className="flex items-center justify-between gap-3">
                    <div><p className="font-medium">{b.service}</p><p className="text-sm text-umber">{b.tailorName}</p></div>
                    <Link to={`/me/orders?open=${b._id}`} className="rounded-full border border-linen px-3 py-1 text-sm hover:border-brass">Review</Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="Quick actions">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Find a tailor", to: "/explore", icon: <Search size={19} /> },
                { label: "My orders", to: "/me/orders", icon: <Package size={19} /> },
                { label: "Measurements", to: "/me/measurements", icon: <Ruler size={19} /> },
                { label: "My profile", to: "/me/profile", icon: <User size={19} /> },
              ].map((a) => (
                <Link key={a.label} to={a.to} className="flex flex-col items-center gap-2 rounded-2xl border border-brass/25 bg-brass/8 px-3 py-4 text-center text-umber transition-all hover:scale-[1.04] hover:border-brass/60">
                  <span className="text-gold">{a.icon}</span><span className="text-sm font-semibold">{a.label}</span>
                </Link>
              ))}
            </div>
            {s && s.lifetimeValue > 0 && <p className="mt-4 text-center text-sm text-taupe">You've spent {inr(s.lifetimeValue)} with local tailors so far.</p>}
          </Panel>
          <Panel title="Measurements" action={<Link to="/me/measurements" className="text-sm text-gold">Manage</Link>}>
            <p className="text-umber">Save your measurements once and attach them to any booking — no re-measuring at every shop.</p>
          </Panel>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-5 text-4xl">{saved.length ? "Your saved tailors" : "Top-rated near you"}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{(saved.length ? saved : recs).slice(0, 3).map((t) => <TailorCard key={t._id} t={t} />)}</div>
      </section>
    </AppPage>
  );
}

export function CustomerOrders() {
  return <AppPage title="Your orders" subtitle="Follow each garment from request to delivery."><OrderDesk role="Customer" /></AppPage>;
}

/* ───────── Measurements ───────── */
const TEMPLATES: Record<string, string[]> = {
  "Kurta / suit": ["Chest / Bust", "Waist", "Hip", "Shoulder", "Sleeve length", "Kurta length", "Neck"],
  Blouse: ["Bust", "Under bust", "Shoulder", "Blouse length", "Sleeve length", "Armhole"],
  "Shirt / blazer": ["Chest", "Waist", "Shoulder", "Sleeve length", "Shirt length", "Neck", "Bicep"],
  Trousers: ["Waist", "Hip", "Thigh", "Knee", "Bottom", "Inseam", "Length"],
};

export function Measurements() {
  const { data, loading, reload } = useFetch<{ docs: Measurement[] }>("/customer/measurements");
  const [edit, setEdit] = useState<Partial<Measurement> | null>(null);
  const toast = useToast();
  const del = async (m: Measurement) => {
    if (!confirm(`Delete "${m.label}"?`)) return;
    try { await api.delete(`/customer/measurements/${m._id}`); reload(); toast("Measurement profile deleted"); } catch (e) { toast(errMsg(e), "err"); }
  };
  return (
    <AppPage title="Measurements" subtitle="Reusable measurement profiles — for you, or anyone you book for."
      actions={<Button onClick={() => setEdit({ label: "", unit: "in", values: {} })}><Plus size={17} />New profile</Button>}>
      {loading ? <Spinner /> : !data?.docs.length ? (
        <Empty title="No measurements saved" body="Add a profile once and attach it to any booking. Your tailor sees it instantly." action={<Button onClick={() => setEdit({ label: "", unit: "in", values: {} })}>Add measurements</Button>} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {data.docs.map((m) => (
            <Panel key={m._id} title={m.label} action={<div className="flex gap-1"><Button variant="ghost" size="sm" onClick={() => setEdit(m)} aria-label="Edit"><Pencil size={15} /></Button><Button variant="ghost" size="sm" onClick={() => del(m)} aria-label="Delete"><Trash2 size={15} /></Button></div>}>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(m.values).map(([k, v]) => <div key={k} className="rounded-xl bg-brass/10 px-3 py-2"><p className="text-xs text-umber">{k}</p><p className="font-display text-2xl">{v}<span className="text-sm text-umber">{m.unit === "in" ? "″" : " cm"}</span></p></div>)}
              </div>
              <p className="mt-3 text-xs text-umber">Updated {date(m.updatedAt, { day: "numeric", month: "short", year: "numeric" })}</p>
            </Panel>
          ))}
        </div>
      )}
      {edit && <MeasureModal m={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </AppPage>
  );
}

function MeasureModal({ m, onClose, onSaved }: { m: Partial<Measurement>; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [label, setLabel] = useState(m.label || "");
  const [unit, setUnit] = useState<"in" | "cm">(m.unit || "in");
  const [vals, setVals] = useState<Record<string, string>>(m.values || {});
  const [extra, setExtra] = useState("");
  const [busy, setBusy] = useState(false);
  const keys = Object.keys(vals);

  const apply = (tpl: string) => {
    const next: Record<string, string> = {};
    TEMPLATES[tpl].forEach((k) => (next[k] = vals[k] || ""));
    setVals(next);
    if (!label) setLabel(tpl);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      if (m._id) await api.put(`/customer/measurements/${m._id}`, { label, unit, values: vals });
      else await api.post("/customer/measurements", { label, unit, values: vals });
      toast("Measurements saved"); onSaved();
    } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} title={m._id ? "Edit measurements" : "New measurement profile"} wide>
      <form onSubmit={save} className="space-y-5">
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field label="Profile name"><input className="field" required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="My kurta, Dad's suit…" /></Field>
          <Field label="Unit">
            <div className="flex rounded-[10px] border border-linen bg-white p-1">
              {(["in", "cm"] as const).map((u) => <button type="button" key={u} onClick={() => setUnit(u)} className={`rounded-md px-3 py-1.5 text-sm cursor-pointer ${unit === u ? "gold-grad text-white shadow-[0_6px_16px_-8px_rgba(168,132,60,.9)]" : "text-walnut"}`}>{u === "in" ? "inches" : "cm"}</button>)}
            </div>
          </Field>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-walnut">Start from a template</p>
          <div className="flex flex-wrap gap-2">{Object.keys(TEMPLATES).map((t) => <button type="button" key={t} onClick={() => apply(t)} className="rounded-full border border-linen px-3 py-1.5 text-sm hover:border-brass cursor-pointer">{t}</button>)}</div>
        </div>
        {keys.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {keys.map((k) => (
              <Field key={k} label={k}>
                <input className="field" inputMode="decimal" value={vals[k]} onChange={(e) => setVals({ ...vals, [k]: e.target.value.replace(/[^\d.]/g, "") })} placeholder={unit} />
              </Field>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input className="field" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Add another measurement (e.g. Wrist)" aria-label="Custom measurement name" />
          <Button type="button" variant="line" onClick={() => { if (extra.trim()) { setVals({ ...vals, [extra.trim()]: "" }); setExtra(""); } }}>Add</Button>
        </div>
        <Button size="lg" className="w-full" loading={busy}>Save measurements</Button>
      </form>
    </Modal>
  );
}

/* ───────── Profile ───────── */
export function CustomerProfile() {
  const toast = useToast();
  const { data, loading } = useFetch<{ doc: { name: string; phone: string; address: string; city: string; state: string; gender: string; profilepic: string; emailid: string } }>("/customer/me");
  const [f, setF] = useState({ name: "", phone: "", address: "", city: "", state: "", gender: "" });
  const [pic, setPic] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const { user, signIn } = useAuth();

  useEffect(() => { if (data) { const d = data.doc; setF({ name: d.name || "", phone: d.phone || "", address: d.address || "", city: d.city || "", state: d.state || "", gender: d.gender || "" }); } }, [data]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => fd.append(k, v));
    if (pic) fd.append("profilepic", pic);
    try {
      await api.put("/customer/me", fd);
      if (user) signIn(localStorage.getItem("atelier.token")!, { ...user, name: f.name });
      toast("Profile updated");
    } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  if (loading) return <AppPage title="Profile"><Spinner /></AppPage>;
  return (
    <AppPage title="Profile" subtitle={data?.doc.emailid}>
      <form onSubmit={save} className="grid max-w-3xl gap-6 glass !rounded-3xl p-6 md:p-8">
        <div className="flex items-center gap-4">
          {pic ? <img src={URL.createObjectURL(pic)} alt="" className="h-20 w-20 rounded-full object-cover" /> : <Monogram name={f.name || "A"} src={data?.doc.profilepic} size={80} />}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-linen px-4 py-2 text-sm hover:border-brass"><Camera size={16} />Change photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => setPic(e.target.files?.[0] || null)} /></label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input className="field" value={f.name} onChange={set("name")} /></Field>
          <Field label="Mobile"><input className="field" inputMode="numeric" maxLength={10} value={f.phone} onChange={set("phone")} /></Field>
          <Field label="Address" className="sm:col-span-2"><input className="field" value={f.address} onChange={set("address")} /></Field>
          <Field label="City"><input className="field" value={f.city} onChange={set("city")} /></Field>
          <Field label="State"><input className="field" value={f.state} onChange={set("state")} /></Field>
          <Field label="Gender"><select className="field" value={f.gender} onChange={set("gender")}><option value="">Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option></select></Field>
        </div>
        <div><Button size="lg" loading={busy}>Save profile</Button></div>
      </form>
    </AppPage>
  );
}
