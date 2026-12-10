import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Armchair, Clock, Headphones, ArrowRight, MapPin } from "lucide-react";

export const metadata = {
  title: "About Us | Rethanesh Bus Service",
  description: "Learn about Rethanesh Bus Service — our story, values, and commitment to safe, comfortable, on-time travel across South India.",
};

const STATS = [
  { value: "4", label: "Modern Coaches" },
  { value: "8+", label: "Routes Served" },
  { value: "98.4%", label: "On-Time Record" },
  { value: "24/7", label: "Customer Support" },
];

const VALUES = [
  { icon: ShieldCheck, title: "Safety First", desc: "Every coach is equipped with CCTV cameras, live GPS tracking, and verified, licensed drivers trained in defensive driving." },
  { icon: Armchair, title: "Passenger Comfort", desc: "Plush 2+1 sleeper berths and 2x2 push-back seats with dual-zone AC, USB charging, and free Wi-Fi on every bus." },
  { icon: Clock, title: "Punctuality", desc: "We maintain a 98.4% on-time departure record. Your time matters — we plan every schedule with buffer for traffic and rest stops." },
  { icon: Headphones, title: "Always Available", desc: "Our Gandhipuram dispatch team is reachable 24/7 via phone, WhatsApp, and email for any booking or travel query." },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <div className="bg-navy py-12 px-4 text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-skybrand">Our Story</span>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white mt-2">About Us</h1>
        <p className="text-slate-300 text-sm mt-2 max-w-xl mx-auto">
          Trusted travel partner for Tamil Nadu & South India since day one.
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">

        {/* Story + Image */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-skybrand">Who We Are</span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-navy">
              Built on Punctuality, Hygiene & Passenger Trust
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed">
              Headquartered at the Gandhipuram Omni Bus Stand in Coimbatore, Rethanesh Bus Service
              was founded with a single mission — to make intercity bus travel in Tamil Nadu and
              Karnataka as comfortable, safe, and reliable as possible.
            </p>
            <p className="text-slate-600 text-sm leading-relaxed">
              Our fleet of 4 modern blue coaches connects Coimbatore with Chennai, Bangalore,
              Madurai, Salem, Tirupur, and Erode daily. Every bus is maintained to airline-grade
              hygiene standards, deep-cleaned before every trip, and inspected by certified mechanics.
            </p>
            <p className="text-slate-600 text-sm leading-relaxed">
              Whether it is an overnight business trip to Chennai, a family pilgrimage to Tirupati,
              or a wedding charter across Tamil Nadu — Rethanesh Bus Service delivers a calm,
              dependable journey every single time.
            </p>
            <Link
              href="/booking/search?from=Coimbatore&to=Chennai"
              className="inline-flex items-center gap-2 rounded-xl bg-navy hover:bg-redbrand text-white text-sm font-semibold px-5 py-2.5 transition-colors"
            >
              Book a Journey <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="relative rounded-2xl overflow-hidden shadow-card border-4 border-white aspect-[16/10]">
            <Image
              src="/assets/buses.png"
              alt="Rethanesh Bus Service fleet"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          {STATS.map((s) => (
            <div key={s.label} className="bg-navy rounded-2xl p-6 text-center">
              <p className="font-heading text-3xl font-bold text-skybrand">{s.value}</p>
              <p className="text-slate-300 text-sm mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Values */}
        <div>
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-skybrand">What Drives Us</span>
            <h2 className="font-heading text-2xl font-bold text-navy mt-1">Our Core Values</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100">
                  <div className="h-12 w-12 rounded-xl bg-navy flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-skybrand" />
                  </div>
                  <h3 className="font-heading font-bold text-navy text-base mb-2">{v.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Address */}
        <div className="bg-navy rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase text-skybrand flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> Head Office & Boarding Hub
            </p>
            <p className="text-white font-semibold">42, Omni Bus Stand Road, Gandhipuram</p>
            <p className="text-slate-300 text-sm">Coimbatore, Tamil Nadu — 641012</p>
          </div>
          <a
            href="https://maps.google.com/?q=Gandhipuram+Omni+Bus+Stand+Coimbatore"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-skybrand hover:bg-skybrand-600 text-white text-sm font-semibold px-5 py-2.5 transition-colors shrink-0"
          >
            Open in Google Maps <ArrowRight className="h-4 w-4" />
          </a>
        </div>

      </div>
    </div>
  );
}
