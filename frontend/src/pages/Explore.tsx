import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Nav, Footer } from "../components/Layout";
import { TailorCard } from "../components/TailorCard";
import { Button, Empty, Spinner } from "../components/ui";
import { useFetch } from "../lib/useFetch";
import type { Tailor } from "../lib/types";

const CATS = ["Men", "Women", "Kids"];
const SORTS: [string, string][] = [["recommended", "Recommended"], ["rating", "Highest rated"], ["price", "Lowest price"], ["experience", "Most experienced"], ["newest", "Newest"]];

export default function Explore() {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  const [showFilters, setShowFilters] = useState(false);
  const get = (k: string) => sp.get(k) || "";

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    setSp(next, { replace: true });
  };

  // Debounce the free-text search into the URL
  useEffect(() => {
    const t = setTimeout(() => { if (q !== get("q")) update({ q }); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const query = new URLSearchParams(sp);
  query.set("limit", "9");
  const { data, loading, error } = useFetch<{ docs: Tailor[]; total: number; page: number; totalPages: number }>(`/tailors?${query}`);
  const cities = useFetch<{ cities: string[] }>("/tailors/cities").data?.cities ?? [];
  const specs = useFetch<{ specialties: string[] }>(`/tailors/specialties${get("category") ? `?category=${get("category")}` : ""}`).data?.specialties ?? [];

  const active = ["city", "category", "specialty", "verified", "homeVisit"].filter((k) => get(k));
  const chip = (on: boolean) => `rounded-full border px-3.5 py-1.5 text-sm transition-colors cursor-pointer ${on ? "border-transparent gold-grad text-white" : "border-linen bg-ivory text-walnut hover:border-brass"}`;

  const filters = (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-medium text-walnut">City</p>
        <select className="field" value={get("city")} onChange={(e) => update({ city: e.target.value })}>
          <option value="">All cities</option>
          {cities.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-walnut">Stitching for</p>
        <div className="flex flex-wrap gap-2">
          {CATS.map((c) => <button key={c} type="button" className={chip(get("category") === c)} onClick={() => update({ category: get("category") === c ? "" : c, specialty: "" })}>{c}</button>)}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-walnut">Garment or service</p>
        <select className="field" value={get("specialty")} onChange={(e) => update({ specialty: e.target.value })}>
          <option value="">Anything</option>
          {specs.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="space-y-2.5">
        <label className="flex cursor-pointer items-center gap-2.5 text-walnut"><input type="checkbox" className="h-4 w-4 accent-[#A8843C]" checked={get("verified") === "true"} onChange={(e) => update({ verified: e.target.checked ? "true" : "" })} />Verified studios only</label>
        <label className="flex cursor-pointer items-center gap-2.5 text-walnut"><input type="checkbox" className="h-4 w-4 accent-[#A8843C]" checked={get("homeVisit") === "true"} onChange={(e) => update({ homeVisit: e.target.checked ? "true" : "" })} />Offers home fittings</label>
      </div>
      {active.length > 0 && <Button variant="ghost" size="sm" onClick={() => { setQ(""); setSp({}, { replace: true }); }}>Clear all filters</Button>}
    </div>
  );

  return (
    <div className="weave min-h-screen">
      <Nav />
      <div className="hero-banner px-5 pb-16 pt-12 text-center">
        <h1 className="text-[clamp(2.6rem,5.5vw,4.2rem)] font-medium text-[#FFF8EC]">Find a Tailor</h1>
        <p className="mt-2 text-xl text-[#D6C7A8]">Discover skilled, verified tailors near you</p>
      </div>
      <main className="mx-auto -mt-9 max-w-7xl px-5 pb-20 md:px-8">
        <div className="glass flex flex-col gap-3 p-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gold" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, garment or city" className="field h-12 rounded-full pl-11" aria-label="Search tailors" />
          </div>
          <select value={get("sort") || "recommended"} onChange={(e) => update({ sort: e.target.value === "recommended" ? "" : e.target.value })} className="field h-12 rounded-full sm:w-56" aria-label="Sort by">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <Button variant="line" size="lg" className="lg:hidden" onClick={() => setShowFilters(true)}><SlidersHorizontal size={17} /> Filters{active.length ? ` (${active.length})` : ""}</Button>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block"><div className="glass sticky top-24 p-5"><p className="mb-4 font-display text-xl">Filters</p>{filters}</div></aside>
          {showFilters && (
            <div className="fixed inset-0 z-[70] bg-espresso/50 lg:hidden" onClick={() => setShowFilters(false)}>
              <div className="absolute inset-y-0 right-0 w-[85%] max-w-sm overflow-y-auto bg-ivory p-6" onClick={(e) => e.stopPropagation()}>
                <div className="mb-6 flex items-center justify-between"><h2 className="text-3xl">Filters</h2><button onClick={() => setShowFilters(false)} aria-label="Close filters"><X /></button></div>
                {filters}
                <Button className="mt-8 w-full" onClick={() => setShowFilters(false)}>Show {data?.total ?? ""} tailors</Button>
              </div>
            </div>
          )}

          <section aria-live="polite">
            {data && !loading && <p className="mb-4 text-umber">{data.total} {data.total === 1 ? "tailor" : "tailors"}{get("city") ? ` in ${get("city")}` : ""}</p>}
            {loading ? <Spinner label="Finding tailors" /> : error ? <Empty title="We couldn't load tailors" body={error} /> :
              data && data.docs.length === 0 ? (
                <Empty title="No tailors match yet" body="Try another city or clear a filter — new studios join every week." action={<Button variant="line" onClick={() => { setQ(""); setSp({}); }}>Clear filters</Button>} />
              ) : (
                <>
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data?.docs.map((t) => <TailorCard key={t._id} t={t} />)}</div>
                  {data && data.totalPages > 1 && (
                    <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
                      {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((p) => (
                        <button key={p} onClick={() => { update({ page: p === 1 ? "" : String(p) }); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                          aria-current={p === data.page} className={`h-10 w-10 rounded-full cursor-pointer ${p === data.page ? "gold-grad text-white shadow-[0_6px_16px_-8px_rgba(168,132,60,.9)]" : "border border-linen bg-ivory hover:border-brass"}`}>{p}</button>
                      ))}
                    </nav>
                  )}
                </>
              )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
