import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Link, useNavigate, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, LogOut, Search, Sparkles, Scissors, LayoutGrid, Package, Ruler, User, Star, ShieldCheck, Users, Settings, Megaphone } from "lucide-react";
import { Logo, Monogram } from "./ui";
import { useAuth, homeFor } from "../lib/auth";
import type { Role } from "../lib/types";
import { api } from "../lib/api";

// Announcement set by admins in Settings — fetched once per page load.
let announcementCache: Promise<string> | null = null;
function useAnnouncement() {
  const [text, setText] = useState("");
  useEffect(() => {
    announcementCache ??= api.get("/public/settings").then((r) => String(r.data.announcement || "")).catch(() => "");
    announcementCache.then(setText);
  }, []);
  return text;
}

const LINKS: Record<Role | "Guest", { to: string; label: string; icon: typeof Search }[]> = {
  Guest: [{ to: "/explore", label: "Find a Tailor", icon: Search }, { to: "/#how", label: "How it Works", icon: Sparkles }, { to: "/#studios", label: "For Tailors", icon: Scissors }],
  Customer: [{ to: "/me", label: "Dashboard", icon: LayoutGrid }, { to: "/explore", label: "Find Tailor", icon: Search }, { to: "/me/orders", label: "Orders", icon: Package }, { to: "/me/measurements", label: "Measurements", icon: Ruler }, { to: "/me/profile", label: "My Profile", icon: User }],
  Tailor: [{ to: "/studio", label: "Dashboard", icon: LayoutGrid }, { to: "/studio/orders", label: "Orders", icon: Package }, { to: "/studio/reviews", label: "Reviews", icon: Star }, { to: "/studio/profile", label: "My Studio", icon: User }],
  Admin: [{ to: "/admin", label: "Overview", icon: LayoutGrid }, { to: "/admin/users", label: "Users", icon: Users }, { to: "/admin/tailors", label: "Tailors", icon: ShieldCheck }, { to: "/admin/orders", label: "Orders", icon: Package }, { to: "/admin/reviews", label: "Reviews", icon: Star }, { to: "/admin/settings", label: "Settings", icon: Settings }],
};

export function Nav({ dark = false }: { dark?: boolean }) {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const links = LINKS[user?.utype ?? "Guest"];
  const end = (to: string) => ["/me", "/studio", "/admin"].includes(to);

  const announcement = useAnnouncement();
  const out = () => { signOut(); nav("/"); };
  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `relative flex items-center gap-1.5 py-1 text-[1.05rem] font-medium tracking-[0.04em] transition-colors ${
      isActive ? (dark ? "text-brass" : "text-gold") : dark ? "text-[#E6D6B2] hover:text-brass" : "text-umber hover:text-gold"
    } ${isActive ? "after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-brass after:to-transparent" : ""}`;

  return (
    <>
      {announcement && (
        <div className="gold-grad flex items-center justify-center gap-2 px-4 py-1.5 text-center text-[0.98rem] font-semibold tracking-[0.02em] text-white">
          <Megaphone size={15} />{announcement}
        </div>
      )}
      <header className={`sticky top-0 z-50 backdrop-blur-[18px] ${dark ? "border-b border-brass/15 bg-espresso/75" : "border-b border-brass/25 bg-ivory/72 shadow-[0_2px_32px_rgba(168,132,60,0.08)]"}`}>
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <Logo light={dark} to={user ? homeFor(user.utype) : "/"} />
          <nav className={`hidden items-center md:flex ${links.length > 5 ? "gap-5" : "gap-7"}`} aria-label="Main">
            {links.map((l) => {
              const I = l.icon;
              return l.to.includes("#")
                ? <a key={l.to} href={l.to} className={linkCls({ isActive: false })}><I size={15} />{l.label}</a>
                : <NavLink key={l.to} to={l.to} end={end(l.to)} className={linkCls}><I size={15} />{l.label}</NavLink>;
            })}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <span className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3.5 text-[0.98rem] ring-1 ${dark ? "bg-brass/10 text-ivory ring-brass/30" : "bg-brass/12 text-walnut ring-brass/35"}`}>
                  <Monogram name={user.name || user.emailid} size={26} />
                  {(user.name || user.emailid).split(" ")[0]}
                </span>
                <button onClick={out} className="gold-grad inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[0.98rem] font-semibold tracking-[0.04em] text-white transition-transform hover:scale-105 cursor-pointer">
                  <LogOut size={14} /> Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={`rounded-full px-4 py-1.5 text-[1.02rem] font-medium tracking-[0.04em] ${dark ? "text-[#E6D6B2] hover:text-brass" : "text-umber hover:text-gold"}`}>Sign In</Link>
                <Link to="/signup" className="gold-grad rounded-full px-5 py-2 text-[1.02rem] font-semibold tracking-[0.04em] text-white transition-transform hover:scale-105">Get Started</Link>
              </>
            )}
          </div>
          <button className={`md:hidden ${dark ? "text-brass" : "text-gold"}`} onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="fixed inset-x-0 top-[68px] z-40 flex flex-col gap-1 border-b border-brass/25 bg-ivory/95 p-5 shadow-xl backdrop-blur-xl md:hidden">
            {links.map((l) => { const I = l.icon; return <a key={l.to} href={l.to} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-lg text-umber hover:bg-brass/10"><I size={17} className="text-gold" />{l.label}</a>; })}
            {user ? <button onClick={out} className="mt-2 flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-lg text-gold"><LogOut size={17} />Logout</button>
              : <div className="mt-2 flex gap-2"><Link to="/login" className="flex-1 rounded-full border border-brass/45 py-2.5 text-center">Sign In</Link><Link to="/signup" className="gold-grad flex-1 rounded-full py-2.5 text-center text-white">Get Started</Link></div>}
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-brass/25 bg-ivory/70 backdrop-blur">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-umber">A marketplace for India's neighbourhood tailors — verified, reviewed and bookable in minutes.</p>
        </div>
        <div className="text-sm"><p className="mb-2 font-medium text-ink">Customers</p><ul className="space-y-1.5 text-umber"><li><Link to="/explore">Find a tailor</Link></li><li><Link to="/signup">Create an account</Link></li><li><a href="/#how">How booking works</a></li></ul></div>
        <div className="text-sm"><p className="mb-2 font-medium text-ink">Tailors</p><ul className="space-y-1.5 text-umber"><li><Link to="/signup?role=Tailor">List your studio</Link></li><li><a href="/#studios">Pricing</a></li><li><a href="/#trust">Verification</a></li></ul></div>
        <div className="text-sm"><p className="mb-2 font-medium text-ink">Company</p><ul className="space-y-1.5 text-umber"><li>Made in Patiala, Punjab</li><li>hello@theatelier.in</li></ul></div>
      </div>
      <p className="border-t border-brass/20 py-4 text-center text-xs text-taupe">© {new Date().getFullYear()} The Atelier. Built at Thapar Institute of Engineering & Technology.</p>
    </footer>
  );
}

export function AppPage({ title, subtitle, actions, children }: { title?: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="weave min-h-screen">
      <Nav />
      <main className="mx-auto max-w-7xl px-5 pb-20 pt-8 md:px-8 md:pt-12">
        {title && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-4xl md:text-[2.9rem]">{title}</h1>
              {subtitle && <p className="mt-2 text-umber">{subtitle}</p>}
            </div>
            {actions}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

export function Guard({ role, children }: { role: Role; children: ReactNode }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (user.utype !== role) return <Navigate to={homeFor(user.utype)} replace />;
  return <>{children}</>;
}

/** Dark brown welcome banner with gold pinstripes and glass stat tiles (the v1 signature). */
export function HeroBanner({ eyebrow, title, subtitle, stats = [], action }: {
  eyebrow: string; title: string; subtitle?: ReactNode; stats?: { value: ReactNode; label: string }[]; action?: ReactNode;
}) {
  return (
    <div className="hero-banner mb-8 rounded-[22px] p-8 shadow-[0_30px_60px_-40px_rgba(42,31,14,.9)] md:p-11">
      <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-brass">{eyebrow}</p>
          <h1 className="mt-2 font-script text-[clamp(2.6rem,6vw,4.2rem)] font-normal leading-[1.05] text-[#FFF8EC]">{title}</h1>
          {subtitle && <p className="mt-2 max-w-xl text-lg text-[#D6C7A8]">{subtitle}</p>}
          {action && <div className="mt-5">{action}</div>}
        </div>
        {stats.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {stats.map((s) => (
              <div key={s.label} className="stat-tile min-w-[104px] px-5 py-4 text-center">
                <p className="font-display text-[2rem] leading-none text-[#FFF8EC]">{s.value}</p>
                <p className="mt-1.5 text-xs tracking-wider text-brass">{s.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
