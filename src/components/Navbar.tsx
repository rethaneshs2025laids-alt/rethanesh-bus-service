"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Home,
  Bus,
  Star,
  Info,
  ImageIcon,
  Phone,
  Ticket,
  ArrowRight,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";

const navLinks = [
  { href: "/#top", label: "Home", icon: Home },
  { href: "/fleet", label: "Our Fleet", icon: Bus },
  { href: "/services", label: "Our Services", icon: Star },
  { href: "/about", label: "About Us", icon: Info },
  { href: "/gallery", label: "Gallery", icon: ImageIcon },
  { href: "/#contact", label: "Contact Us", icon: Phone },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  return (
    <header className="sticky top-0 z-40 w-full bg-navy text-white shadow-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="relative h-10 w-16 rounded-lg bg-white p-0.5 overflow-hidden shadow-sm">
              <Image
                src="/assets/logo.png"
                alt="Rethanesh Bus Service Logo"
                fill
                className="object-contain"
                priority
              />
            </div>
            <div className="leading-tight hidden sm:block">
              <span className="brand-italic text-lg tracking-wide text-white block">
                RETHANESH
              </span>
              <span className="text-[10px] tracking-[0.22em] text-skybrand uppercase block font-semibold">
                — BUS SERVICE —
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5 text-sm">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center gap-1.5 text-slate-200 hover:text-skybrand transition-colors font-medium py-1"
                >
                  <Icon className="h-3.5 w-3.5 text-skybrand" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right CTAs */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/my-bookings"
              className="flex items-center gap-1.5 text-sm font-medium text-white/90 hover:text-skybrand px-3 py-2 rounded-xl border border-white/15 hover:border-skybrand/50 transition-all"
            >
              <Ticket className="h-4 w-4 text-skybrand" />
              <span>My Bookings</span>
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="flex items-center gap-1 text-xs font-semibold bg-white/10 px-3 py-2 rounded-xl text-skybrand"
              >
                <ShieldCheck className="h-4 w-4" /> Admin
              </Link>
            )}
            <Link
              href="/#book-widget"
              className="inline-flex items-center gap-1.5 rounded-full bg-redbrand hover:bg-redbrand-700 text-white font-semibold text-sm px-5 py-2.5 shadow-lg shadow-redbrand/30 transition-all hover:scale-[1.02]"
            >
              <span>Book Now</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="lg:hidden bg-navy-950 border-t border-white/10 px-4 py-4 space-y-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-slate-200 hover:bg-white/10"
              >
                <Icon className="h-4 w-4 text-skybrand" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <div className="pt-2 flex flex-col gap-2 border-t border-white/10">
            <Link
              href="/my-bookings"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/20 py-2.5 text-sm font-medium"
            >
              <Ticket className="h-4 w-4 text-skybrand" />
              My Bookings
            </Link>
            <Link
              href="/#book-widget"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 rounded-full bg-redbrand py-2.5 text-sm font-semibold"
            >
              Book Now <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
