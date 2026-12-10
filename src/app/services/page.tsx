import Link from "next/link";
import { ArrowRight, Bus, Users, MapPin, ShieldCheck, Clock, Headphones, Ticket, FileText } from "lucide-react";

export const metadata = {
  title: "Our Services | Rethanesh Bus Service",
  description: "Discover all services offered by Rethanesh Bus Service — scheduled routes, charters, corporate travel, and more.",
};

const SERVICES = [
  {
    icon: Bus,
    title: "Scheduled Express Routes",
    description: "Daily AC Sleeper and Seater buses connecting Coimbatore with Chennai, Bangalore, Madurai, Salem, Tirupur, and Erode. Book online in minutes.",
    cta: { label: "View Routes", href: "/booking/search?from=Coimbatore&to=Chennai" },
  },
  {
    icon: Users,
    title: "Wedding & Event Charters",
    description: "Hire one or more Rethanesh coaches for weddings, receptions, and family events. Decorated buses, punctual pickup, and courteous drivers.",
    cta: { label: "Enquire Now", href: "/#contact" },
  },
  {
    icon: MapPin,
    title: "Pilgrimage & Tour Packages",
    description: "Comfortable group travel to Tirupati, Rameswaram, Palani, Sabarimala, and other pilgrimage destinations across South India.",
    cta: { label: "Enquire Now", href: "/#contact" },
  },
  {
    icon: ShieldCheck,
    title: "Corporate Employee Transport",
    description: "Reliable daily shuttle and outstation travel for IT parks, factories, and corporate campuses. Monthly contracts available.",
    cta: { label: "Contact Us", href: "/#contact" },
  },
  {
    icon: Ticket,
    title: "Online Ticket Booking",
    description: "Book seats in 3 easy steps — search, select your seat, and pay securely via UPI, Cards, or Net Banking. Instant E-Ticket on your phone.",
    cta: { label: "Book Now", href: "/booking/search?from=Coimbatore&to=Chennai" },
  },
  {
    icon: Clock,
    title: "Pay at Counter",
    description: "Prefer to pay in person? Walk into our Gandhipuram counter and book your ticket directly with our staff — no app needed.",
    cta: { label: "Get Directions", href: "https://maps.google.com/?q=Gandhipuram+Omni+Bus+Stand+Coimbatore" },
  },
  {
    icon: FileText,
    title: "GST Tax Invoice",
    description: "Corporate travellers can enter their GSTIN at checkout and instantly download a GST-compliant Tax Invoice PDF for reimbursement.",
    cta: { label: "Book & Get Invoice", href: "/booking/search?from=Coimbatore&to=Chennai" },
  },
  {
    icon: Headphones,
    title: "24/7 Customer Support",
    description: "Our Gandhipuram dispatch team is available round the clock via phone, WhatsApp, and email for bookings, cancellations, and lost items.",
    cta: { label: "Contact Support", href: "/#contact" },
  },
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <div className="bg-navy py-12 px-4 text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-skybrand">What We Offer</span>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white mt-2">Our Services</h1>
        <p className="text-slate-300 text-sm mt-2 max-w-xl mx-auto">
          From daily express routes to full bus charters — we have a service for every journey.
        </p>
      </div>

      {/* Services Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 flex flex-col justify-between hover:shadow-card hover:border-skybrand/30 transition-all">
                <div>
                  <div className="h-12 w-12 rounded-xl bg-navy flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-skybrand" />
                  </div>
                  <h2 className="font-heading font-bold text-navy text-base mb-2">{s.title}</h2>
                  <p className="text-slate-600 text-sm leading-relaxed">{s.description}</p>
                </div>
                <Link
                  href={s.cta.href}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-skybrand hover:text-redbrand transition-colors"
                >
                  {s.cta.label} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
