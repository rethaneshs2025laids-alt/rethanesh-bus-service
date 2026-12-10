import Link from "next/link";
import Image from "next/image";
import { Phone, Mail, MapPin, ShieldCheck } from "lucide-react";
import { COMPANY_INFO } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="bg-navy text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative h-12 w-20 bg-white rounded-xl p-1 overflow-hidden">
                <Image
                  src="/assets/logo.png"
                  alt="Rethanesh Bus Service"
                  fill
                  className="object-contain"
                />
              </div>
              <div>
                <h3 className="brand-italic text-lg text-white">RETHANESH</h3>
                <p className="text-xs text-skybrand font-semibold tracking-wider">BUS SERVICE</p>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {COMPANY_INFO.tagline} Serving Tamil Nadu &amp; South India with premium AC Sleepers,
              luxury Seaters, and reliable charter coaches.
            </p>
            <p className="text-xs text-slate-400">GSTIN: {COMPANY_INFO.gstin}</p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading font-semibold text-base mb-4 text-skybrand">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><Link href="/#fleet" className="hover:text-white transition">Our Fleet</Link></li>
              <li><Link href="/#services" className="hover:text-white transition">Charter &amp; Tours</Link></li>
              <li><Link href="/my-bookings" className="hover:text-white transition">My Bookings &amp; Refunds</Link></li>
              <li><Link href="/#faq" className="hover:text-white transition">Travel Policies &amp; FAQ</Link></li>
              <li>
                <Link href="/admin" className="inline-flex items-center gap-1.5 text-skybrand hover:underline">
                  <ShieldCheck className="h-3.5 w-3.5" /> Staff / Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Routes */}
          <div>
            <h4 className="font-heading font-semibold text-base mb-4 text-skybrand">
              Popular Routes
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><Link href="/booking/search?from=Coimbatore&to=Chennai" className="hover:text-white">Coimbatore ↔ Chennai</Link></li>
              <li><Link href="/booking/search?from=Coimbatore&to=Bangalore" className="hover:text-white">Coimbatore ↔ Bangalore</Link></li>
              <li><Link href="/booking/search?from=Coimbatore&to=Madurai" className="hover:text-white">Coimbatore ↔ Madurai</Link></li>
              <li><Link href="/booking/search?from=Coimbatore&to=Salem" className="hover:text-white">Coimbatore ↔ Salem</Link></li>
              <li><Link href="/booking/search?from=Coimbatore&to=Tirupur" className="hover:text-white">Coimbatore ↔ Tirupur</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading font-semibold text-base mb-4 text-skybrand">
              24/7 Support Desk
            </h4>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-skybrand shrink-0 mt-1" />
                <span>{COMPANY_INFO.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-skybrand shrink-0" />
                <a href="tel:+919585569778" className="hover:text-white">+91 95855 69778</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-skybrand shrink-0" />
                <a href="mailto:info@rethaneshbusbooking.com" className="hover:text-white">info@rethaneshbusbooking.com</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {COMPANY_INFO.name}. All rights reserved.</p>
          <p>{COMPANY_INFO.motto}</p>
        </div>
      </div>
    </footer>
  );
}
