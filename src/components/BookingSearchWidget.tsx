"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  ArrowLeftRight,
  Calendar,
  Users,
  ArrowRight,
  Bus,
} from "lucide-react";
import { CITIES } from "@/lib/constants";
import { getTodayISO } from "@/lib/utils";
import { useToast } from "./ui/toast";

interface Props {
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  initialPassengers?: number;
  compact?: boolean;
}

export function BookingSearchWidget({
  initialFrom = "Coimbatore",
  initialTo = "Chennai",
  initialDate,
  initialPassengers = 1,
  compact = false,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const today = getTodayISO();

  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialDate || today);
  const [returnDate, setReturnDate] = useState("");
  const [passengers, setPassengers] = useState(initialPassengers);

  const handleSwap = () => {
    setFrom(to);
    setTo(from);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from.trim() || !to.trim()) {
      toast({
        title: "Select origin and destination",
        description: "Please choose both From and To cities.",
        type: "error",
      });
      return;
    }
    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      toast({
        title: "Same city selected",
        description: "Origin and destination cities must be different.",
        type: "error",
      });
      return;
    }
    if (date < today) {
      toast({
        title: "Invalid date",
        description: "Journey date cannot be in the past.",
        type: "error",
      });
      return;
    }

    const params = new URLSearchParams({
      from: from.trim(),
      to: to.trim(),
      date,
      passengers: String(passengers),
      ...(returnDate ? { returnDate } : {}),
    });
    router.push(`/booking/search?${params.toString()}`);
  };

  return (
    <div
      id="book-widget"
      className={`glass-card rounded-2xl shadow-card overflow-hidden ${
        compact ? "p-4" : ""
      }`}
    >
      {!compact && (
        <div className="bg-navy px-5 py-3.5 flex items-center gap-2.5 text-white">
          <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center">
            <Bus className="h-4 w-4 text-skybrand" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-base sm:text-lg leading-tight">
              Book Your Journey
            </h2>
            <p className="text-[11px] text-skybrand">Instant seat confirmation &amp; GST invoice</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className={compact ? "" : "p-5 space-y-3.5"}>
        <div
          className={
            compact
              ? "grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              : "space-y-3.5"
          }
        >
          {/* From + Swap + To */}
          <div className={compact ? "md:col-span-5 grid grid-cols-11 gap-2 items-center" : "grid grid-cols-11 gap-2 items-end"}>
            <div className="col-span-5">
              <label htmlFor="from-city" className="block text-xs font-semibold text-navy/80 mb-1">
                From
              </label>
              <div className="relative">
                <MapPin className="h-4 w-4 text-skybrand absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="from-city"
                  list="rethanesh-cities-from"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  placeholder="Origin city"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-skybrand"
                  required
                />
                <datalist id="rethanesh-cities-from">
                  {CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="col-span-1 flex justify-center pb-1">
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Swap origin and destination"
                title="Swap From & To"
                className="h-9 w-9 rounded-full border border-slate-200 bg-surface hover:bg-skybrand hover:text-white text-navy flex items-center justify-center transition-colors shadow-sm"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
            </div>

            <div className="col-span-5">
              <label htmlFor="to-city" className="block text-xs font-semibold text-navy/80 mb-1">
                To
              </label>
              <div className="relative">
                <MapPin className="h-4 w-4 text-redbrand absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="to-city"
                  list="rethanesh-cities-to"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="Destination city"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-skybrand"
                  required
                />
                <datalist id="rethanesh-cities-to">
                  {CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className={compact ? "md:col-span-4 grid grid-cols-2 gap-2" : "grid grid-cols-1 sm:grid-cols-2 gap-3"}>
            <div>
              <label htmlFor="journey-date" className="block text-xs font-semibold text-navy/80 mb-1">
                Journey Date
              </label>
              <div className="relative">
                <Calendar className="h-4 w-4 text-skybrand absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="journey-date"
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-9 pr-2.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-skybrand"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="return-date" className="block text-xs font-semibold text-navy/80 mb-1">
                Return <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="return-date"
                  type="date"
                  min={date || today}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full pl-9 pr-2.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-skybrand"
                />
              </div>
            </div>
          </div>

          {/* Passengers + Search CTA */}
          <div className={compact ? "md:col-span-3 flex gap-2 items-end" : "space-y-3"}>
            <div className={compact ? "w-28" : ""}>
              <label htmlFor="passengers-count" className="block text-xs font-semibold text-navy/80 mb-1">
                Passengers
              </label>
              <div className="relative">
                <Users className="h-4 w-4 text-skybrand absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="passengers-count"
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-navy focus:outline-none focus:ring-2 focus:ring-skybrand"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "Seat" : "Seats"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              className={`${
                compact ? "flex-1" : "w-full"
              } inline-flex items-center justify-center gap-2 rounded-xl bg-redbrand hover:bg-redbrand-700 text-white font-semibold py-3 px-5 shadow-lg shadow-redbrand/25 transition-all hover:scale-[1.01]`}
            >
              <span>Search Buses</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
