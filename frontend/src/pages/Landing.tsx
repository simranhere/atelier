import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, ShieldCheck, Ruler, MessageSquareQuote, IndianRupee, Store, ClipboardList, BadgeCheck } from "lucide-react";
import { Nav, Footer } from "../components/Layout";
import { TapeTracker } from "../components/Tape";
import { TailorCard } from "../components/TailorCard";
import { Stars } from "../components/ui";
import { useFetch } from "../lib/useFetch";
import type { Review, Tailor, Booking } from "../lib/types";

interface Stats { tailors: number; verified: number; cities: number; delivered: number; reviews: number; avgRating: number }

const DEMO_ORDER: Pick<Booking, "status" | "history"> = {
  status: "Stitching",
  history: [
    { status: "Requested", at: new Date(Date.now() - 6 * 864e5).toISOString(), by: "Customer", note: "" },
    { status: "Confirmed", at: new Date(Date.now() - 5 * 864e5).toISOString(), by: "Tailor", note: "" },
    { status: "Stitching", at: new Date(Date.now() - 2 * 864e5).toISOString(), by: "Tailor", note: "" },
  ],
};

export default function Landing() {
  const nav = useNavigate();
  const [city, setCity] = useState("");
  const [what, setWhat] = useState("");
  const stats = useFetch<Stats>("/public/stats").data;
  const featured = useFetch<{ docs: Tailor[]; reviews: Review[] }>("/public/featured").data;
  const cities = useFetch<{ cities: string[] }>("/tailors/cities").data?.cities ?? [];

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (city) p.set("city", city);
    if (what) p.set("q", what);
    nav(`/explore?${p}`);
  };

  return (
    <div className="weave">
      <div className="hero-banner">
        <Nav dark />
        {/* ── Hero ── */}
        <section className="relative overflow-hidden">
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:pb-28 lg:pt-20">
            <div>
              <p className="font-script text-4xl text-brass">Bespoke, but nearby.</p>
              <h1 className="mt-3 max-w-[15ch] text-[clamp(2.7rem,5.8vw,4.9rem)] font-medium leading-[1.02] text-[#FFF8EC]">
                The tailor down the street, now a tap away.
              </h1>
              <p className="mt-6 max-w-xl text-xl text-[#D6C7A8]">
                Compare verified tailors near you by price, speciality and real reviews. Book with your saved measurements and watch your outfit move from cutting table to doorstep.
              </p>

              <form onSubmit={go} className="mt-9 flex max-w-xl flex-col gap-2 rounded-2xl bg-ivory p-2 sm:flex-row sm:rounded-full">
                <label className="sr-only" htmlFor="h-city">City</label>
                <select id="h-city" value={city} onChange={(e) => setCity(e.target.value)} className="rounded-full bg-transparent px-4 py-2.5 text-walnut outline-none sm:w-40">
                  <option value="">Any city</option>
                  {cities.map((c) => <option key={c}>{c}</option>)}
                </select>
                <span className="hidden w-px bg-linen sm:block" />
                <label className="sr-only" htmlFor="h-what">What do you need stitched?</label>
                <input id="h-what" value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Sherwani, blouse, alteration…" className="min-w-0 flex-1 bg-transparent px-4 py-2.5 outline-none placeholder:text-[#A99878]" />
                <button className="inline-flex items-center justify-center gap-2 rounded-full gold-grad px-6 py-3 font-semibold tracking-[0.03em] text-white transition-transform hover:scale-[1.03] cursor-pointer"><Search size={17} /> Find tailors</button>
              </form>
            </div>

            {/* Live order preview — the product, not an illustration */}
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15 }}
              className="seam rounded-[28px] bg-ivory p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)] md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-umber">Order ATL-DEMO01</p>
                  <p className="font-display text-3xl">Designer blouse</p>
                  <p className="text-sm text-walnut">Razia Begum Couture, Patiala</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-umber">Ready in</p>
                  <p className="font-display text-3xl text-gold">5 days</p>
                </div>
              </div>
              <div className="my-6"><TapeTracker booking={DEMO_ORDER} /></div>
              <div className="rounded-xl bg-brass/10 p-4 text-sm">
                <p className="text-walnut"><b className="font-medium text-ink">Razia:</b> Cutting done, embroidery on the sleeves started. Trial on Friday?</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center text-sm">
                {[["Bust", "34″"], ["Shoulder", "14″"], ["Sleeve", "10″"]].map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-linen py-2"><p className="text-umber">{k}</p><p className="font-display text-xl">{v}</p></div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>
        <div className="tape h-6 border-y border-walnut/40" aria-hidden />
      </div>

      {/* ── Traction, said plainly ── */}
      {stats && (
        <section className="mx-auto max-w-7xl px-5 py-10 md:px-8">
          <p className="max-w-4xl font-display text-[1.7rem] leading-snug text-walnut md:text-3xl">
            Right now, <b className="font-semibold text-ink">{stats.tailors} studios</b> across <b className="font-semibold text-ink">{stats.cities} cities</b> take bookings on The Atelier.{" "}
            {stats.delivered > 0 && <>They've delivered <b className="font-semibold text-ink">{stats.delivered} orders</b>{stats.avgRating > 0 && <>, rated <b className="font-semibold text-ink">{stats.avgRating} out of 5</b> by the people who wore them</>}.</>}
          </p>
        </section>
      )}

      {/* ── Problem ── */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:px-8 lg:grid-cols-[1fr_1.2fr]">
        <h2 className="max-w-[14ch] text-5xl md:text-6xl">Great tailoring has a discovery problem.</h2>
        <div className="grid gap-8 sm:grid-cols-2">
          {[
            ["Found by word of mouth", "The best darzi in town has no website, no listing and no reviews. You find them through an aunt — or you don't."],
            ["Prices are a guess", "Every quote is negotiated at the counter, so you can't compare or plan a budget before walking in."],
            ["“Kab tak ready hoga?”", "No one knows when an order will be ready until they call — three times. Wedding deadlines make it worse."],
            ["Tailors lose work too", "Skilled craftspeople depend on walk-ins and festival rushes, with no steady pipeline or digital record of their craft."],
          ].map(([t, d]) => (
            <div key={t} className="border-t border-walnut/25 pt-4">
              <h3 className="text-2xl">{t}</h3>
              <p className="mt-2 text-umber">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works (a real sequence) ── */}
      <section id="how" className="scroll-mt-20 border-y border-linen bg-ivory">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <h2 className="text-5xl">How a booking works</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-4">
            {[
              [Search, "Find", "Filter by city, garment and budget. Every profile shows a price list, turnaround time and verified reviews."],
              [Ruler, "Book", "Pick a service, attach a saved measurement profile, choose a studio visit or home fitting."],
              [ClipboardList, "Track", "Your tailor confirms a quote and date, then moves the order along the tape — stitching, trial, ready."],
              [MessageSquareQuote, "Review", "Once it's delivered, rate the fit. Only real, delivered orders can leave a review."],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof Search;
              return (
                <li key={t as string}>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-5xl text-brass">{i + 1}</span>
                    <I size={22} className="text-walnut" />
                  </div>
                  <h3 className="mt-3 text-3xl">{t as string}</h3>
                  <p className="mt-2 text-umber">{d as string}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── Featured ── */}
      {featured && featured.docs.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-5xl">Studios people love</h2>
            <Link to="/explore" className="rounded-full border border-walnut/30 px-5 py-2 text-walnut hover:border-gold hover:text-gold">See all tailors</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.docs.slice(0, featured.docs.length >= 6 ? 6 : 3).map((t) => <TailorCard key={t._id} t={t} />)}
          </div>
        </section>
      )}

      {/* ── Trust ── */}
      <section id="trust" className="scroll-mt-20 mx-auto max-w-7xl px-5 pb-20 md:px-8">
        <div className="glass grid gap-6 !rounded-[28px] p-8 md:grid-cols-3 md:p-12">
          <div className="md:col-span-3"><h2 className="text-4xl">Built on trust, not just listings</h2></div>
          {[
            [ShieldCheck, "Aadhaar-verified studios", "Tailors complete KYC with OCR-assisted Aadhaar upload. We store only the last four digits; our team reviews every document."],
            [BadgeCheck, "Reviews you can believe", "Ratings come only from customers whose order was marked delivered — no anonymous five-star spam."],
            [Store, "Privacy by default", "A tailor's phone number is revealed only after you book, and your measurements are shared only with the tailor you choose."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Search;
            return <div key={t as string}><I className="text-sage" /><h3 className="mt-3 text-2xl">{t as string}</h3><p className="mt-1.5 text-umber">{d as string}</p></div>;
          })}
        </div>
      </section>

      {/* ── For tailors / business model ── */}
      <section id="studios" className="hero-banner scroll-mt-20 text-ivory">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 lg:grid-cols-2">
          <div>
            <p className="font-script text-4xl text-brass">For tailors</p>
            <h2 className="mt-2 max-w-[16ch] text-5xl text-ivory md:text-6xl">Your studio, online in ten minutes.</h2>
            <p className="mt-5 max-w-lg text-lg font-light text-[#D9C9A6]">List your services and prices, show your best work, and manage every order from one desk — no app to learn, works on any phone.</p>
            <Link to="/signup?role=Tailor" className="mt-8 inline-flex rounded-full gold-grad px-6 py-3 font-semibold tracking-[0.03em] text-white transition-transform hover:scale-[1.03]">List your studio free</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="stat-tile p-6 sm:col-span-2">
              <IndianRupee className="text-brass" />
              <p className="mt-3 font-display text-4xl">Free to list. 8% only when you deliver.</p>
              <p className="mt-2 text-[#D9C9A6]">No subscription, no listing fee. A small commission on completed orders keeps the platform running.</p>
            </div>
            {[["Order desk", "Accept, quote and update orders; customers are notified automatically."], ["Earnings view", "Monthly revenue, pipeline value and repeat clients at a glance."], ["Portfolio & price list", "Photos of your work and a clear menu of services."], ["Verified badge", "Pass KYC once and stand out in search results."]].map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-ivory/[.06] p-5"><p className="text-xl font-display">{t}</p><p className="mt-1 text-sm text-[#D9C9A6]">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Voices ── */}
      {featured && featured.reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <h2 className="mb-10 text-5xl">From the fitting room</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {featured.reviews.slice(0, 3).map((r) => (
              <figure key={r._id} className="glass lift p-6">
                <Stars value={r.star} />
                <blockquote className="mt-3 font-display text-2xl leading-snug">“{r.review}”</blockquote>
                <figcaption className="mt-4 text-sm text-umber">{r.customerName}, {r.service}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-5 pb-24 md:px-8">
        <div className="hero-banner seam rounded-[28px] px-8 py-16 text-center text-ivory">
          <h2 className="text-5xl text-ivory">Your next outfit starts with a measurement.</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/signup" className="gold-grad rounded-full px-6 py-3 font-semibold tracking-[0.03em] text-white transition-transform hover:scale-[1.03]">Create a free account</Link>
            <Link to="/explore" className="rounded-full border border-ivory/60 px-6 py-3 font-medium hover:bg-ivory/10">Browse tailors</Link>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
}
