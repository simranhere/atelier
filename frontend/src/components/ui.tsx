import { createContext, useCallback, useContext, useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Star, X, AlertCircle, Scissors } from "lucide-react";
import { Link } from "react-router-dom";
import type { BookingStatus } from "../lib/types";
import { initials } from "../lib/format";
import { mediaUrl } from "../lib/api";

/* ───────── Brand ───────── */
export function Logo({ light = false, to = "/" }: { light?: boolean; to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 no-underline" aria-label="The Atelier home">
      <Scissors size={22} strokeWidth={1.5} className={light ? "text-brass" : "text-gold"} />
      <span className={`font-script text-[2.15rem] leading-none ${light ? "text-ivory" : "text-ink"}`}>The Atelier</span>
    </Link>
  );
}

/* ───────── Buttons ───────── */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "gold" | "dark" | "ghost" | "line" | "danger"; size?: "sm" | "md" | "lg"; loading?: boolean };
export function Button({ variant = "gold", size = "md", loading, className = "", children, disabled, ...rest }: BtnProps) {
  const v = {
    gold: "gold-grad text-white shadow-[0_8px_20px_-10px_rgba(168,132,60,.9)] hover:brightness-105 hover:-translate-y-px",
    dark: "bg-espresso text-ivory hover:bg-walnut",
    ghost: "text-umber hover:bg-brass/10",
    line: "border border-brass/45 bg-ivory/70 text-walnut hover:border-gold hover:text-gold",
    danger: "border border-sindoor/35 text-sindoor hover:bg-sindoor/5",
  }[variant];
  const s = { sm: "h-8 px-3.5 text-sm", md: "h-10 px-5 text-[1.05rem]", lg: "h-12 px-7 text-[1.12rem]" }[size];
  return (
    <button {...rest} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[0.03em] transition-all disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${v} ${s} ${className}`}>
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

/* ───────── Form fields ───────── */
export function Field({ label, error, hint, children, className = "" }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-walnut">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-sindoor">{error}</span> : hint ? <span className="mt-1 block text-xs text-umber">{hint}</span> : null}
    </label>
  );
}

/* ───────── Status ───────── */
export const STATUS_STYLE: Record<BookingStatus, string> = {
  Requested: "bg-[#8B6B3A] text-white",
  Confirmed: "bg-[#4A3520] text-white",
  Stitching: "bg-[#9C7630] text-white",
  Trial: "bg-[#7A5C2E] text-white",
  Ready: "bg-[#4F7A5A] text-white",
  Delivered: "bg-[#3F6B4F] text-white",
  Declined: "bg-sindoor text-white",
  Cancelled: "bg-[#7D6F5E] text-white",
};
export function StatusPill({ status }: { status: BookingStatus }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold tracking-wide ${STATUS_STYLE[status]}`}>
    {status === "Delivered" && <Check size={12} />}{status}</span>;
}

export function Verified({ small }: { small?: boolean }) {
  return (
    <span title="Identity verified by The Atelier" className={`inline-flex items-center gap-1 rounded-full bg-sage/12 font-semibold text-[#3F6B4F] ring-1 ring-sage/35 ${small ? "px-1.5 py-0 text-[12px]" : "px-2.5 py-0.5 text-xs"}`}>
      <Check size={small ? 10 : 12} strokeWidth={2.5} /> Verified
    </span>
  );
}

/* ───────── Stars ───────── */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} className={i <= Math.round(value) ? "fill-brass text-brass" : "text-linen"} />
      ))}
    </span>
  );
}
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  const words = ["", "Poor", "Fair", "Good", "Great", "Exceptional"];
  return (
    <div className="flex items-center gap-3">
      <div className="flex" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star`}
            onMouseEnter={() => setHover(i)} onClick={() => onChange(i)} className="p-0.5 cursor-pointer">
            <Star size={28} className={i <= (hover || value) ? "fill-brass text-brass" : "text-linen"} />
          </button>
        ))}
      </div>
      <span className="font-display text-lg italic text-umber">{words[hover || value]}</span>
    </div>
  );
}

/* ───────── Avatar ───────── */
export function Monogram({ name, src, size = 48, className = "" }: { name: string; src?: string; size?: number; className?: string }) {
  const url = mediaUrl(src);
  if (url) return <img src={url} alt="" width={size} height={size} className={`rounded-full object-cover ${className}`} style={{ width: size, height: size }} />;
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brass to-[#7A5C2E] font-display font-semibold text-white ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}>{initials(name)}</span>
  );
}

/* ───────── Fabric swatch (portfolio placeholder) ───────── */
const FABRICS = [
  ["#7B2D3B", "#C6A75E"], ["#2F4858", "#E6D6B2"], ["#C98B2B", "#5A2E1A"], ["#3D6FB0", "#F3EBD8"],
  ["#6B3F69", "#E9C46A"], ["#3F6B4F", "#F3EBD8"], ["#B5523B", "#F7E3C3"], ["#22313F", "#C6A75E"],
];
function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
export function Swatch({ seed, label, className = "" }: { seed: string; label?: string; className?: string }) {
  const h = hash(seed);
  const [a, b] = FABRICS[h % FABRICS.length];
  const patterns = [
    `repeating-linear-gradient(45deg, ${a} 0 6px, ${a}dd 6px 8px)`,
    `repeating-linear-gradient(0deg, ${b}33 0 2px, transparent 2px 14px), repeating-linear-gradient(90deg, ${b}33 0 2px, transparent 2px 14px), ${a}`,
    `radial-gradient(${b}55 1.2px, transparent 1.6px) 0 0/10px 10px, ${a}`,
    `repeating-linear-gradient(90deg, ${b}40 0 1px, transparent 1px 9px), ${a}`,
  ];
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: patterns[(h >> 3) % patterns.length] }}>
      {label && <span className="absolute right-3 top-2 font-display text-lg italic" style={{ color: b }}>{label}</span>}
    </div>
  );
}

/* ───────── Misc ───────── */
export function Spinner({ label = "Loading" }: { label?: string }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-umber" role="status"><Loader2 className="animate-spin" size={18} /> {label}…</div>;
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="glass px-6 py-12 text-center">
      <p className="font-display text-2xl text-ink">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-md text-umber">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`glass p-5 md:p-6 ${className}`}>
      {(title || action) && (
        <>
          <div className="flex items-center justify-between gap-3">
            {title && <h2 className="text-[1.45rem]">{title}</h2>}
            {action}
          </div>
          <div className="divider mb-4 mt-3" />
        </>
      )}
      {children}
    </section>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-espresso/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
            initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-brass/30 bg-ivory p-6 shadow-2xl sm:rounded-3xl ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}>
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 className="text-3xl">{title}</h2>
              <button onClick={onClose} className="rounded-full p-1.5 text-umber hover:bg-linen/60 cursor-pointer" aria-label="Close"><X size={20} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ───────── Toasts ───────── */
type Toast = { id: number; msg: string; kind: "ok" | "err" };
const ToastCtx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, msg, kind }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-[80] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={`pointer-events-auto flex items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-lg ${t.kind === "ok" ? "gold-grad text-white shadow-[0_6px_16px_-8px_rgba(168,132,60,.9)]" : "bg-sindoor text-ivory"}`}>
              {t.kind === "ok" ? <Check size={16} className="mt-0.5 text-brass" /> : <AlertCircle size={16} className="mt-0.5" />}
              {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
