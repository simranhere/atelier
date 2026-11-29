import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Scissors, ShoppingBag } from "lucide-react";
import { Button, Field, Logo } from "../components/ui";
import { api, errMsg } from "../lib/api";
import { homeFor, useAuth } from "../lib/auth";
import type { Role } from "../lib/types";

function Frame({ children, wide = false }: { children: ReactNode; quote?: string; wide?: boolean }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12" style={{ background: "linear-gradient(135deg, #F7EFDD 0%, #EEDDB8 55%, #E5CB98 100%)" }}>
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-white/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-brass/30 blur-3xl" />
      <div className={`relative w-full ${wide ? "max-w-[34rem]" : "max-w-[28rem]"}`}>
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="glass !rounded-[22px] !bg-ivory/85 p-8 shadow-[0_30px_70px_-35px_rgba(107,76,42,.55)] sm:p-10">{children}</div>
        <p className="mt-6 text-center text-sm text-umber">Bespoke tailoring, right around the corner.</p>
      </div>
    </main>
  );
}

const DEMOS: { role: Role; email: string; pwd: string; label: string }[] = [
  { role: "Customer", email: "ananya@demo.atelier.in", pwd: "Demo@1234", label: "Customer" },
  { role: "Tailor", email: "razia@demo.atelier.in", pwd: "Demo@1234", label: "Tailor" },
  { role: "Admin", email: "admin@theatelier.in", pwd: "Admin@1234", label: "Admin" },
];

export function Login() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const { user, signIn } = useAuth();
  const [emailid, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState(() => {
    if (sp.get("blocked")) { const m = sessionStorage.getItem("atelier.blocked"); sessionStorage.removeItem("atelier.blocked"); return m || "Your account has been blocked. Contact support."; }
    return sp.get("expired") ? "Your session expired. Please sign in again." : "";
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) nav(homeFor(user.utype), { replace: true }); }, [user, nav]);

  const submit = async (e?: React.FormEvent, creds?: { email: string; pwd: string }) => {
    e?.preventDefault();
    const body = { emailid: (creds?.email ?? emailid).trim(), pwd: creds?.pwd ?? pwd };
    if (!body.emailid || !body.pwd) return setErr("Enter your email and password");
    setBusy(true); setErr("");
    try {
      const r = await api.post("/user/login", body);
      signIn(r.data.token, r.data.doc);
      const next = sp.get("next");
      nav(next && next.startsWith("/") ? next : homeFor(r.data.doc.utype), { replace: true });
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Frame>
      <h1 className="text-center text-[2.7rem]">Welcome Back</h1>
      <p className="mt-1 text-center text-umber">Sign in to continue your bespoke journey</p>
      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {err && <p role="alert" className="rounded-xl bg-sindoor/8 px-4 py-3 text-sm text-sindoor">{err}</p>}
        <Field label="Email"><input className="field" type="email" autoComplete="email" value={emailid} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
        <Field label="Password">
          <div className="relative">
            <input className="field pr-11" type={show ? "text" : "password"} autoComplete="current-password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-umber cursor-pointer" aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
        </Field>
        <Button size="lg" className="w-full" loading={busy}>Sign In</Button>
        <p className="text-center text-umber">New here? <Link to="/signup" className="font-semibold text-gold hover:underline">Create an account</Link></p>
      </form>

      <div className="divider my-7" />
      <div>
        <p className="text-center font-display text-lg">Exploring the demo?</p>
        <p className="mt-0.5 text-center text-sm text-umber">Sign in instantly as a sample account</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {DEMOS.map((d) => (
            <Button key={d.role} type="button" variant="line" size="sm" disabled={busy} onClick={() => submit(undefined, { email: d.email, pwd: d.pwd })}>{d.label}</Button>
          ))}
        </div>
      </div>
    </Frame>
  );
}

export function Signup() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const { user, signIn } = useAuth();
  const [role, setRole] = useState<"Customer" | "Tailor">(sp.get("role") === "Tailor" ? "Tailor" : "Customer");
  const [f, setF] = useState({ name: "", emailid: "", phone: "", city: "", pwd: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => { if (user) nav(homeFor(user.utype), { replace: true }); }, [user, nav]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => { setF({ ...f, [k]: e.target.value }); setErrs({ ...errs, [k]: "" }); };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = role === "Tailor" ? "Enter your studio or full name" : "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.emailid)) e.emailid = "Enter a valid email";
    if (role === "Tailor" && !/^[6-9]\d{9}$/.test(f.phone)) e.phone = "Enter a 10-digit mobile number";
    if (f.phone && !/^[6-9]\d{9}$/.test(f.phone)) e.phone = "Enter a 10-digit mobile number";
    if (f.pwd.length < 8) e.pwd = "Use at least 8 characters";
    setErrs(e);
    return !Object.keys(e).length;
  };

  const strength = [/.{8,}/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(f.pwd)).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true); setErr("");
    try {
      const r = await api.post("/user/signup", { ...f, utype: role });
      signIn(r.data.token, r.data.doc);
      nav(role === "Tailor" ? "/studio/profile?welcome=1" : "/explore", { replace: true });
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  const RoleBtn = ({ value, icon, title, body }: { value: "Customer" | "Tailor"; icon: ReactNode; title: string; body: string }) => (
    <button type="button" onClick={() => setRole(value)} aria-pressed={role === value}
      className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${role === value ? "border-gold bg-white shadow-[inset_0_0_0_1px_#A8843C,0_10px_24px_-16px_rgba(168,132,60,.8)]" : "border-brass/30 bg-ivory/60 hover:border-brass"}`}>
      <span className={role === value ? "text-gold" : "text-umber"}>{icon}</span>
      <p className="mt-2 font-display text-[1.05rem]">{title}</p>
      <p className="text-sm text-umber">{body}</p>
    </button>
  );

  return (
    <Frame wide>
      <h1 className="text-center text-[2.5rem]">Create Account</h1>
      <p className="mt-1 text-center text-umber">Begin your bespoke journey with The Atelier</p>
      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <RoleBtn value="Customer" icon={<ShoppingBag size={22} />} title="I need a tailor" body="Book, track and review" />
          <RoleBtn value="Tailor" icon={<Scissors size={22} />} title="I'm a tailor" body="Get bookings online" />
        </div>
        {err && <p role="alert" className="rounded-xl bg-sindoor/8 px-4 py-3 text-sm text-sindoor">{err}</p>}
        <Field label={role === "Tailor" ? "Studio or full name" : "Full name"} error={errs.name}><input className="field" value={f.name} onChange={set("name")} aria-invalid={!!errs.name} autoComplete="name" /></Field>
        <Field label="Email" error={errs.emailid}><input className="field" type="email" value={f.emailid} onChange={set("emailid")} aria-invalid={!!errs.emailid} autoComplete="email" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={role === "Tailor" ? "Mobile" : "Mobile (optional)"} error={errs.phone}><input className="field" inputMode="numeric" maxLength={10} value={f.phone} onChange={set("phone")} aria-invalid={!!errs.phone} /></Field>
          <Field label="City"><input className="field" value={f.city} onChange={set("city")} placeholder="Patiala" /></Field>
        </div>
        <Field label="Password" error={errs.pwd}>
          <div className="relative">
            <input className="field pr-11" type={show ? "text" : "password"} value={f.pwd} onChange={set("pwd")} aria-invalid={!!errs.pwd} autoComplete="new-password" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-umber cursor-pointer" aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {f.pwd && <div className="mt-2 flex gap-1" aria-label={`Password strength ${strength} of 4`}>{[0, 1, 2, 3].map((i) => <i key={i} className={`h-1 flex-1 rounded-full ${i < strength ? (strength > 2 ? "bg-sage" : "bg-brass") : "bg-linen"}`} />)}</div>}
        </Field>
        <Button size="lg" className="w-full" loading={busy}>{role === "Tailor" ? "Create studio account" : "Create account"}</Button>
        <p className="text-center text-umber">Already a member? <Link to="/login" className="font-semibold text-gold hover:underline">Sign in</Link></p>
      </form>
    </Frame>
  );
}
