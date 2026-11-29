import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Search, ShieldAlert, ShieldCheck, Ban, UserPlus, Trash2, Megaphone, Percent, ToggleLeft, Activity } from "lucide-react";
import { AppPage, HeroBanner } from "../../components/Layout";
import { Bars } from "../../components/Bars";
import { Button, Empty, Field, Modal, Monogram, Panel, Spinner, Stars, StatusPill, Verified, useToast } from "../../components/ui";
import { useFetch } from "../../lib/useFetch";
import { api, errMsg, mediaUrl } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { ago, date, dateTime, inr } from "../../lib/format";
import type { Booking, BookingStatus, Review, Tailor, User } from "../../lib/types";

interface LogItem { _id: string; admin: string; action: string; target: string; note: string; createdAt: string }
interface Stats {
  users: { total: number; customers: number; tailors: number; admins: number; blocked: number };
  tailors: { total: number; verified: number; pendingKyc: number; avgRating: number };
  bookings: { total: number; active: number; delivered: number; byStatus: Record<string, number>; completionRate: number };
  gmv: number; platformRevenue: number; feePercent: number; reviews: number;
  topCities: { city: string; count: number }[]; topServices: { service: string; count: number }[];
  weeks: { week: string; customers: number; tailors: number }[];
  recentActions: LogItem[];
}

const ORDER: BookingStatus[] = ["Requested", "Confirmed", "Stitching", "Trial", "Ready", "Delivered", "Declined", "Cancelled"];

const ACTION_LABEL: Record<string, string> = {
  "user.block": "Blocked", "user.unblock": "Unblocked", "admin.create": "Added admin", "kyc.verify": "Verified studio",
  "kyc.reject": "Rejected KYC", "order.cancel": "Cancelled order", "review.remove": "Removed review", "settings.update": "Changed settings",
};

const chip = (on: boolean) =>
  `rounded-full px-4 py-1.5 text-sm transition-all cursor-pointer ${on ? "gold-grad text-white shadow-[0_6px_16px_-8px_rgba(168,132,60,.9)]" : "bg-ivory/70 text-umber ring-1 ring-brass/25 hover:ring-brass/60"}`;

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative min-w-[240px] flex-1">
      <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gold" />
      <input className="field rounded-full pl-11" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

function useDebounced<T>(v: T, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

function LogList({ items }: { items: LogItem[] }) {
  if (!items.length) return <p className="text-umber">No admin actions yet.</p>;
  return (
    <ul className="space-y-3">
      {items.map((l) => (
        <li key={l._id} className="flex items-start gap-3">
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${l.action.includes("block") && l.action !== "user.unblock" ? "bg-sindoor" : "bg-brass"}`} />
          <div className="min-w-0">
            <p className="text-[1.02rem]"><b className="font-semibold">{ACTION_LABEL[l.action] || l.action}</b> <span className="text-walnut">{l.target}</span></p>
            <p className="text-sm text-taupe">{l.admin} · {ago(l.createdAt)}{l.note ? ` · “${l.note}”` : ""}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ───────────────────────── Overview ───────────────────────── */
export function AdminHome() {
  const { user } = useAuth();
  const { data: s, loading, error } = useFetch<Stats>("/admin/stats");
  if (loading) return <AppPage><Spinner /></AppPage>;
  if (error || !s) return <AppPage title="Overview"><Empty title="Stats didn't load" body={error} /></AppPage>;
  const maxCity = Math.max(1, ...s.topCities.map((c) => c.count));
  const maxSvc = Math.max(1, ...s.topServices.map((c) => c.count));

  return (
    <AppPage>
      <HeroBanner
        eyebrow="Admin console"
        title={`Hello, ${(user?.name || "Admin").split(" ")[0]}`}
        subtitle="Platform health, verification queue and moderation, all in one place."
        stats={[{ value: s.users.total, label: "Users" }, { value: s.bookings.active, label: "Live Orders" }, { value: s.users.blocked, label: "Blocked" }]}
        action={s.tailors.pendingKyc > 0 ? <Link to="/admin/tailors" className="gold-grad inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-semibold text-white"><ShieldAlert size={16} />{s.tailors.pendingKyc} studios awaiting KYC</Link> : undefined}
      />

      <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["Gross order value", inr(s.gmv), `${s.bookings.delivered} delivered orders`],
          ["Platform revenue", inr(s.platformRevenue), `at ${s.feePercent}% commission`],
          ["Verified studios", `${s.tailors.verified}/${s.tailors.total}`, `avg rating ${s.tailors.avgRating || "–"}`],
          ["Completion rate", `${s.bookings.completionRate}%`, `${s.reviews} reviews`],
        ].map(([k, v, sub]) => (
          <div key={k} className="glass lift p-5"><dt className="text-sm text-umber">{k}</dt><dd className="mt-1 font-display text-[2.1rem] leading-tight">{v}</dd><dd className="text-sm text-taupe">{sub}</dd></div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="New sign-ups by week">
          <Bars data={s.weeks.map((w) => ({ label: w.week, values: [w.customers, w.tailors] }))} series={[{ name: "Customers", color: "#A8843C" }, { name: "Tailors", color: "#3D6FB0" }]} />
        </Panel>
        <Panel title="Orders by stage" action={<Link to="/admin/orders" className="text-sm text-gold">All orders</Link>}>
          <ul className="space-y-2.5">
            {ORDER.map((st) => {
              const n = s.bookings.byStatus[st] || 0;
              return (
                <li key={st} className="grid grid-cols-[104px_1fr_36px] items-center gap-3 text-sm">
                  <StatusPill status={st} />
                  <div className="h-2.5 overflow-hidden rounded-full bg-brass/15"><div className="gold-grad h-full rounded-full" style={{ width: `${(n / Math.max(1, s.bookings.total)) * 100}%` }} /></div>
                  <span className="text-right text-umber">{n}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Studios by city">
          <ul className="space-y-2.5">{s.topCities.map((c) => (
            <li key={c.city} className="grid grid-cols-[110px_1fr_30px] items-center gap-3 text-sm"><span>{c.city}</span><div className="h-2.5 rounded-full bg-brass/15"><div className="h-full rounded-full bg-walnut" style={{ width: `${(c.count / maxCity) * 100}%` }} /></div><span className="text-right text-umber">{c.count}</span></li>
          ))}</ul>
          <div className="divider my-5" />
          <h3 className="mb-3 text-xl">Most booked services</h3>
          <ul className="space-y-2.5">{s.topServices.map((c) => (
            <li key={c.service} className="grid grid-cols-[140px_1fr_30px] items-center gap-3 text-sm"><span className="truncate">{c.service}</span><div className="h-2.5 rounded-full bg-brass/15"><div className="h-full rounded-full bg-brass" style={{ width: `${(c.count / maxSvc) * 100}%` }} /></div><span className="text-right text-umber">{c.count}</span></li>
          ))}</ul>
        </Panel>
        <Panel title="Recent admin actions" action={<Link to="/admin/activity" className="text-sm text-gold">Full log</Link>}>
          <LogList items={s.recentActions} />
        </Panel>
      </div>
    </AppPage>
  );
}

/* ───────────────────────── Users ───────────────────────── */
type AdminUser = User & { orders: number; blockedReason?: string; blockedAt?: string; blockedBy?: string };

export function AdminUsers() {
  const toast = useToast();
  const [utype, setUtype] = useState("");
  const [state, setState] = useState("");
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const params = new URLSearchParams({ ...(utype && { utype }), ...(state && { state }), ...(dq && { q: dq }) });
  const { data, loading, reload } = useFetch<{ docs: AdminUser[] }>(`/admin/users?${params}`);
  const [blocking, setBlocking] = useState<AdminUser | null>(null);
  const [adding, setAdding] = useState(false);

  const unblock = async (u: AdminUser) => {
    try { const r = await api.patch(`/admin/users/${u._id}/status`, { block: false }); toast(r.data.msg); reload(); } catch (e) { toast(errMsg(e), "err"); }
  };

  return (
    <AppPage title="Users" subtitle="Search any account, block misuse and manage admins."
      actions={<Button onClick={() => setAdding(true)}><UserPlus size={17} />Add admin</Button>}>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search by name or email" />
        <div className="flex flex-wrap gap-2">
          {[["", "All"], ["Customer", "Customers"], ["Tailor", "Tailors"], ["Admin", "Admins"]].map(([v, l]) => <button key={v} onClick={() => setUtype(v)} className={chip(utype === v)}>{l}</button>)}
        </div>
        <div className="flex gap-2">
          {[["", "Any status"], ["active", "Active"], ["blocked", "Blocked"]].map(([v, l]) => <button key={v} onClick={() => setState(v)} className={chip(state === v)}>{l}</button>)}
        </div>
      </div>
      {loading ? <Spinner /> : !data?.docs.length ? <Empty title="No users match" body="Try a different search or filter." /> : (
        <div className="glass overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead className="text-sm text-taupe"><tr className="border-b border-brass/20"><th className="p-4 font-semibold">User</th><th className="p-4 font-semibold">Role</th><th className="p-4 font-semibold">Orders</th><th className="p-4 font-semibold">Joined</th><th className="p-4 font-semibold">Last sign-in</th><th className="p-4 font-semibold">Status</th><th className="p-4" /></tr></thead>
            <tbody>
              {data.docs.map((u) => (
                <tr key={u._id} className="border-b border-brass/10 last:border-0 hover:bg-brass/5">
                  <td className="p-4"><div className="flex items-center gap-3"><Monogram name={u.name || u.emailid} size={36} /><div><p className="font-semibold">{u.name || "—"}</p><p className="text-sm text-taupe">{u.emailid}</p></div></div></td>
                  <td className="p-4">{u.utype}</td>
                  <td className="p-4">{u.orders}</td>
                  <td className="p-4">{date(u.dos, { day: "numeric", month: "short", year: "2-digit" })}</td>
                  <td className="p-4">{u.lastLogin ? ago(u.lastLogin) : "—"}</td>
                  <td className="p-4">
                    {u.status ? <span className="inline-flex items-center gap-1 font-semibold text-[#3F6B4F]"><ShieldCheck size={15} />Active</span>
                      : <span title={u.blockedReason} className="inline-flex flex-col"><span className="inline-flex items-center gap-1 font-semibold text-sindoor"><Ban size={15} />Blocked</span><span className="max-w-[200px] truncate text-sm text-taupe">{u.blockedReason}</span></span>}
                  </td>
                  <td className="p-4 text-right">
                    {u.utype === "Admin" ? <span className="text-sm text-taupe">Admin</span>
                      : u.status ? <Button size="sm" variant="danger" onClick={() => setBlocking(u)}><Ban size={14} />Block</Button>
                      : <Button size="sm" variant="line" onClick={() => unblock(u)}>Unblock</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {blocking && <BlockModal u={blocking} onClose={() => setBlocking(null)} onDone={() => { setBlocking(null); reload(); }} />}
      {adding && <AddAdminModal onClose={() => setAdding(false)} onDone={() => { setAdding(false); reload(); }} />}
    </AppPage>
  );
}

const REASONS = ["Fake or spam booking requests", "Abusive messages or reviews", "Fraud or payment dispute", "Fake identity or documents"];

function BlockModal({ u, onClose, onDone }: { u: AdminUser; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api.patch(`/admin/users/${u._id}/status`, { block: true, reason }); toast(r.data.msg); onDone(); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={`Block ${u.name || u.emailid}?`}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-umber">They'll be signed out immediately and can't sign in again until you unblock them.{u.utype === "Tailor" ? " Their studio will be hidden from search." : ""} Open requests involving them will be cancelled.</p>
        <div className="flex flex-wrap gap-2">{REASONS.map((r) => <button type="button" key={r} onClick={() => setReason(r)} className={chip(reason === r)}>{r}</button>)}</div>
        <Field label="Reason (shown to the user)"><textarea className="field min-h-20" required maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <Button variant="danger" size="lg" className="w-full" loading={busy} disabled={!reason.trim()}><Ban size={16} />Block account</Button>
      </form>
    </Modal>
  );
}

function AddAdminModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ name: "", emailid: "", pwd: "" });
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await api.post("/admin/admins", f); toast("Admin account created"); onDone(); } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Add an admin">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><input className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email"><input className="field" type="email" required value={f.emailid} onChange={(e) => setF({ ...f, emailid: e.target.value })} /></Field>
        <Field label="Temporary password" hint="At least 8 characters. Share it privately."><input className="field" type="password" minLength={8} required value={f.pwd} onChange={(e) => setF({ ...f, pwd: e.target.value })} /></Field>
        <Button size="lg" className="w-full" loading={busy}>Create admin</Button>
      </form>
    </Modal>
  );
}

/* ───────────────────────── Tailors & KYC ───────────────────────── */
type AdminTailor = Tailor & { userId?: string; accountActive?: boolean };

export function AdminTailors() {
  const toast = useToast();
  const [kyc, setKyc] = useState("Pending");
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const params = new URLSearchParams({ ...(kyc && { kyc }), ...(dq && { q: dq }) });
  const { data, loading, reload } = useFetch<{ docs: AdminTailor[] }>(`/admin/tailors?${params}`);
  const [blocking, setBlocking] = useState<AdminUser | null>(null);

  const decide = async (t: Tailor, decision: "Verified" | "Rejected") => {
    try { await api.patch(`/admin/tailors/${t._id}/kyc`, { decision }); toast(`${t.name} ${decision.toLowerCase()}`); reload(); }
    catch (e) { toast(errMsg(e), "err"); }
  };
  const unblock = async (t: AdminTailor) => {
    try { const r = await api.patch(`/admin/users/${t.userId}/status`, { block: false }); toast(r.data.msg); reload(); } catch (e) { toast(errMsg(e), "err"); }
  };

  return (
    <AppPage title="Tailors & KYC" subtitle="Review identity documents, verify studios and block bad actors.">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search studio, email or city" />
        <div className="flex flex-wrap gap-2">
          {[["Pending", "Awaiting review"], ["Verified", "Verified"], ["Rejected", "Rejected"], ["None", "Not submitted"], ["", "All"]].map(([v, l]) => (
            <button key={v} onClick={() => setKyc(v)} className={chip(kyc === v)}>{l}</button>
          ))}
        </div>
      </div>
      {loading ? <Spinner /> : !data?.docs.length ? <Empty title="Nothing in this queue" body="New KYC submissions will show up here." /> : (
        <div className="glass overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="text-sm text-taupe"><tr className="border-b border-brass/20"><th className="p-4 font-semibold">Studio</th><th className="p-4 font-semibold">City</th><th className="p-4 font-semibold">Aadhaar</th><th className="p-4 font-semibold">Orders</th><th className="p-4 font-semibold">Rating</th><th className="p-4 font-semibold">KYC</th><th className="p-4" /></tr></thead>
            <tbody>
              {data.docs.map((t) => (
                <tr key={t._id} className={`border-b border-brass/10 last:border-0 hover:bg-brass/5 ${t.accountActive === false ? "opacity-60" : ""}`}>
                  <td className="p-4"><div className="flex items-center gap-3"><Monogram name={t.name} src={t.profilepic} size={38} /><div><Link to={`/tailors/${t._id}`} className="font-semibold hover:text-gold">{t.name}</Link><p className="text-sm text-taupe">{t.emailid}</p></div></div></td>
                  <td className="p-4">{t.city || "—"}</td>
                  <td className="p-4">{t.aadharMasked || "—"}{t.aadharcard && <a href={mediaUrl(t.aadharcard)} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 text-gold">view<ExternalLink size={12} /></a>}</td>
                  <td className="p-4">{t.ordersCompleted}</td>
                  <td className="p-4">{t.reviewCount ? t.rating.toFixed(1) : "—"}</td>
                  <td className="p-4">{t.verified ? <Verified small /> : <span className="text-sm text-umber">{t.kycStatus === "None" ? "Not submitted" : t.kycStatus}</span>}</td>
                  <td className="p-4">
                    <div className="flex justify-end gap-2">
                      {t.accountActive === false ? <Button size="sm" variant="line" onClick={() => unblock(t)}>Unblock</Button> : (
                        <>
                          {!t.verified && <Button size="sm" onClick={() => decide(t, "Verified")}>Verify</Button>}
                          {t.verified ? <Button size="sm" variant="ghost" onClick={() => decide(t, "Rejected")}>Revoke</Button> : t.kycStatus !== "Rejected" && <Button size="sm" variant="line" onClick={() => decide(t, "Rejected")}>Reject</Button>}
                          {t.userId && <Button size="sm" variant="danger" onClick={() => setBlocking({ _id: t.userId!, name: t.name, emailid: t.emailid, utype: "Tailor", status: true, orders: t.ordersCompleted })} aria-label={`Block ${t.name}`}><Ban size={14} /></Button>}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {blocking && <BlockModal u={blocking} onClose={() => setBlocking(null)} onDone={() => { setBlocking(null); reload(); }} />}
    </AppPage>
  );
}

/* ───────────────────────── Orders ───────────────────────── */
export function AdminOrders() {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const params = new URLSearchParams({ ...(status && { status }), ...(dq && { q: dq }) });
  const { data, loading, reload } = useFetch<{ docs: Booking[] }>(`/admin/bookings?${params}`);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const cancel = async (e: React.FormEvent) => {
    e.preventDefault(); if (!cancelling) return; setBusy(true);
    try { const r = await api.patch(`/admin/bookings/${cancelling._id}/cancel`, { note }); toast(r.data.msg); setCancelling(null); setNote(""); reload(); }
    catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };

  return (
    <AppPage title="Orders" subtitle="Every order on the platform. Step in and cancel when something goes wrong.">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SearchBox value={q} onChange={setQ} placeholder="Search order code, customer, tailor or garment" />
        <div className="scrollbar-thin flex gap-2 overflow-x-auto pb-1">
          {["", ...ORDER].map((v) => <button key={v} onClick={() => setStatus(v)} className={`shrink-0 ${chip(status === v)}`}>{v || "All"}</button>)}
        </div>
      </div>
      {loading ? <Spinner /> : !data?.docs.length ? <Empty title="No orders match" /> : (
        <div className="glass overflow-x-auto">
          <table className="w-full min-w-[920px] text-left">
            <thead className="text-sm text-taupe"><tr className="border-b border-brass/20"><th className="p-4 font-semibold">Order</th><th className="p-4 font-semibold">Customer</th><th className="p-4 font-semibold">Tailor</th><th className="p-4 font-semibold">Value</th><th className="p-4 font-semibold">Due</th><th className="p-4 font-semibold">Status</th><th className="p-4" /></tr></thead>
            <tbody>
              {data.docs.map((b) => (
                <tr key={b._id} className="border-b border-brass/10 last:border-0 hover:bg-brass/5">
                  <td className="p-4"><p className="font-semibold">{b.service}</p><p className="text-sm text-taupe">{b.code} · {dateTime(b.createdAt)}</p></td>
                  <td className="p-4">{b.customerName}</td>
                  <td className="p-4">{b.tailorName}</td>
                  <td className="p-4">{b.quote || b.estimatedPrice ? inr(b.quote || b.estimatedPrice) : "—"}</td>
                  <td className="p-4">{b.dueDate ? date(b.dueDate) : "—"}</td>
                  <td className="p-4"><StatusPill status={b.status} /></td>
                  <td className="p-4 text-right">{!["Delivered", "Declined", "Cancelled"].includes(b.status) && <Button size="sm" variant="danger" onClick={() => setCancelling(b)}>Cancel</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!cancelling} onClose={() => setCancelling(null)} title={`Cancel order ${cancelling?.code ?? ""}?`}>
        <form onSubmit={cancel} className="space-y-4">
          <p className="text-umber">{cancelling?.customerName} and {cancelling?.tailorName} will both be notified with your note.</p>
          <Field label="Note to both parties"><textarea className="field min-h-20" required value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tailor unreachable for 5 days, refund arranged" /></Field>
          <Button variant="danger" size="lg" className="w-full" loading={busy} disabled={!note.trim()}>Cancel order</Button>
        </form>
      </Modal>
    </AppPage>
  );
}

/* ───────────────────────── Reviews ───────────────────────── */
export function AdminReviews() {
  const toast = useToast();
  const [low, setLow] = useState(false);
  const { data, loading, reload } = useFetch<{ docs: (Review & { tailorName: string })[] }>(`/admin/reviews${low ? "?maxStar=2" : ""}`);
  const remove = async (r: Review) => {
    if (!confirm(`Remove ${r.customerName}'s review? The tailor's rating will be recalculated.`)) return;
    try { const res = await api.delete(`/admin/reviews/${r._id}`); toast(res.data.msg); reload(); } catch (e) { toast(errMsg(e), "err"); }
  };
  return (
    <AppPage title="Reviews" subtitle="Moderate what customers say. Removing a review recalculates the tailor's rating.">
      <div className="mb-5 flex gap-2">
        <button onClick={() => setLow(false)} className={chip(!low)}>All reviews</button>
        <button onClick={() => setLow(true)} className={chip(low)}>1–2 stars only</button>
      </div>
      {loading ? <Spinner /> : !data?.docs.length ? <Empty title="No reviews here" /> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.docs.map((r) => (
            <li key={r._id} className="glass p-5">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-semibold">{r.customerName} <span className="font-normal text-taupe">on</span> {r.tailorName}</p><div className="mt-0.5 flex items-center gap-2 text-sm text-taupe"><Stars value={r.star} size={13} />{r.service} · {ago(r.createdAt)}</div></div>
                <Button size="sm" variant="ghost" onClick={() => remove(r)} aria-label="Remove review"><Trash2 size={15} /></Button>
              </div>
              <p className="mt-2 text-walnut">{r.review}</p>
            </li>
          ))}
        </ul>
      )}
    </AppPage>
  );
}

/* ───────────────────────── Settings ───────────────────────── */
interface Settings { platformFeePercent: number; allowCustomerSignups: boolean; allowTailorSignups: boolean; requireKycForBookings: boolean; announcement: string; supportEmail: string }

export function AdminSettings() {
  const toast = useToast();
  const { data, loading } = useFetch<{ doc: Settings }>("/admin/settings");
  const [f, setF] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data.doc); }, [data]);
  if (loading || !f) return <AppPage title="Platform settings"><Spinner /></AppPage>;

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { const r = await api.put("/admin/settings", f); setF(r.data.doc); toast("Settings saved"); } catch (e) { toast(errMsg(e), "err"); } finally { setBusy(false); }
  };
  const Toggle = ({ k, label, hint }: { k: "allowCustomerSignups" | "allowTailorSignups" | "requireKycForBookings"; label: string; hint: string }) => (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span><span className="block font-semibold">{label}</span><span className="text-sm text-taupe">{hint}</span></span>
      <input type="checkbox" className="mt-1 h-5 w-5 accent-[#A8843C]" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />
    </label>
  );

  return (
    <AppPage title="Platform settings" subtitle="Changes apply instantly across the app and are recorded in the activity log.">
      <form onSubmit={save} className="grid gap-6 lg:grid-cols-2">
        <Panel title="Business">
          <Field label="Commission on delivered orders (%)" hint="Used for platform revenue on the overview."><div className="relative"><Percent size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gold" /><input className="field" type="number" min={0} max={30} step={0.5} value={f.platformFeePercent} onChange={(e) => setF({ ...f, platformFeePercent: Number(e.target.value) })} /></div></Field>
          <div className="mt-4"><Field label="Support email"><input className="field" type="email" value={f.supportEmail} onChange={(e) => setF({ ...f, supportEmail: e.target.value })} /></Field></div>
        </Panel>
        <Panel title="Access">
          <div className="divide-y divide-brass/15">
            <Toggle k="allowCustomerSignups" label="Customer sign-ups open" hint="Turn off to pause new customer accounts." />
            <Toggle k="allowTailorSignups" label="Tailor sign-ups open" hint="Turn off while the KYC queue catches up." />
            <Toggle k="requireKycForBookings" label="Only verified studios take bookings" hint="Unverified tailors stay listed but can't receive requests." />
          </div>
        </Panel>
        <Panel title="Announcement banner" className="lg:col-span-2">
          <Field label="Shown at the top of every page. Leave empty to hide." hint={`${f.announcement.length}/200`}>
            <div className="relative"><Megaphone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gold" /><input className="field pl-11" maxLength={200} value={f.announcement} onChange={(e) => setF({ ...f, announcement: e.target.value })} placeholder="Diwali rush: book at least 10 days ahead" /></div>
          </Field>
          {f.announcement && <div className="gold-grad mt-4 rounded-xl px-4 py-2 text-center text-white">{f.announcement}</div>}
        </Panel>
        <div className="lg:col-span-2"><Button size="lg" loading={busy}><ToggleLeft size={17} />Save settings</Button></div>
      </form>
    </AppPage>
  );
}

/* ───────────────────────── Activity log ───────────────────────── */
export function AdminActivity() {
  const { data, loading } = useFetch<{ docs: LogItem[] }>("/admin/logs");
  return (
    <AppPage title="Activity log" subtitle="Every admin action, newest first.">
      {loading ? <Spinner /> : <Panel title="Admin actions" action={<Activity size={18} className="text-gold" />}><LogList items={data?.docs ?? []} /></Panel>}
    </AppPage>
  );
}
