import { Link } from "react-router-dom";
import { MapPin, Home } from "lucide-react";
import type { Tailor } from "../lib/types";
import { Monogram, Stars, Swatch, Verified } from "./ui";
import { inr, years } from "../lib/format";
import { mediaUrl } from "../lib/api";

export function TailorCard({ t }: { t: Tailor }) {
  const yrs = years(t.since);
  const cover = mediaUrl(t.portfolio?.[0]);
  return (
    <Link to={`/tailors/${t._id}`} className="group flex flex-col overflow-hidden glass lift">
      {cover ? <img src={cover} alt="" className="h-32 w-full object-cover" /> : <Swatch seed={t._id + t.name} className="h-32" label={t.services?.[0]?.name} />}
      <div className="flex flex-1 flex-col p-5">
        <div className="relative z-10 -mt-11 mb-3 flex items-end justify-between">
          <Monogram name={t.name} src={t.profilepic} size={56} className="ring-4 ring-ivory" />
          {t.verified && <Verified />}
        </div>
        <h3 className="text-[1.45rem] leading-tight group-hover:text-gold">{t.name}</h3>
        <p className="text-sm text-umber">{t.specialty || "Tailoring"}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-walnut">
          <span className="inline-flex items-center gap-1"><MapPin size={14} className="text-gold" />{t.city || "—"}</span>
          {yrs > 0 && <span>{yrs} yrs experience</span>}
          {t.homeVisit && <span className="inline-flex items-center gap-1"><Home size={14} className="text-gold" />Home visits</span>}
        </div>
        <div className="mt-auto flex items-end justify-between pt-5">
          <div className="text-sm">
            {t.reviewCount > 0 ? (
              <span className="inline-flex items-center gap-1.5"><Stars value={t.rating} size={13} /><b className="font-medium">{t.rating.toFixed(1)}</b><span className="text-umber">({t.reviewCount})</span></span>
            ) : <span className="text-umber">New on The Atelier</span>}
          </div>
          {t.startingPrice > 0 && <p className="text-right text-sm text-umber">from <span className="font-display text-xl font-semibold text-ink">{inr(t.startingPrice)}</span></p>}
        </div>
      </div>
    </Link>
  );
}
