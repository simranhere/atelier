import { motion } from "framer-motion";
import type { Booking, BookingStatus } from "../lib/types";
import { date } from "../lib/format";

export const FLOW: BookingStatus[] = ["Requested", "Confirmed", "Stitching", "Trial", "Ready", "Delivered"];
const LABEL: Record<string, string> = { Requested: "Requested", Confirmed: "Confirmed", Stitching: "Stitching", Trial: "Trial fit", Ready: "Ready", Delivered: "Delivered" };

/** Order progress drawn as a tape measure: the gold tape unrolls as the garment moves through the workshop. */
export function TapeTracker({ booking, compact = false }: { booking: Pick<Booking, "status" | "history">; compact?: boolean }) {
  const closed = booking.status === "Declined" || booking.status === "Cancelled";
  const reachedAt = (s: BookingStatus) => [...booking.history].reverse().find((h) => h.status === s)?.at;
  // Trial is optional — if the order skipped it, treat it as passed once Ready is reached.
  const idx = closed ? 0 : FLOW.indexOf(booking.status);
  const pct = ((idx + 0.5) / FLOW.length) * 100;

  return (
    <div className={closed ? "opacity-60" : ""}>
      <div className={`relative overflow-hidden rounded-[4px] border border-walnut/20 bg-linen/60 ${compact ? "h-4" : "h-7"}`}>
        <motion.div className="tape absolute inset-y-0 left-0 border-r-2 border-walnut"
          initial={{ width: 0 }} animate={{ width: closed ? "0%" : `${pct}%` }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
      </div>
      {!compact && (
        <ol className="mt-2 grid grid-cols-6 text-center">
          {FLOW.map((s, i) => {
            const done = !closed && i <= idx;
            const at = reachedAt(s);
            return (
              <li key={s} className="px-0.5">
                <span className={`mx-auto mb-1 block h-2 w-2 rounded-full ${done ? "bg-gold" : "bg-linen"} ${i === idx && !closed ? "ring-4 ring-brass/30" : ""}`} />
                <span className={`text-[11px] leading-tight sm:block sm:text-xs ${i === idx && !closed ? "block" : "hidden"} ${done ? "font-medium text-ink" : "text-umber/70"}`}>{LABEL[s]}</span>
                {done && at && <span className="hidden text-[11px] text-umber sm:block">{date(at)}</span>}
              </li>
            );
          })}
        </ol>
      )}
      {closed && !compact && <p className="mt-2 text-sm text-sindoor">This order was {booking.status.toLowerCase()}.</p>}
    </div>
  );
}
