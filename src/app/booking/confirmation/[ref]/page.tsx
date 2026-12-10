"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Download,
  FileText,
  Share2,
  CalendarPlus,
  RotateCcw,
  MapPin,
  Clock,
  Loader2,
} from "lucide-react";
import { BookingStepper } from "@/components/BookingStepper";
import { useToast } from "@/components/ui/toast";
import { BUS_TYPE_LABELS } from "@/lib/constants";
import { addDaysISO, formatDateDisplay, formatINRDecimal, formatTime12h } from "@/lib/utils";

interface BookingDetail {
  bookingRef: string;
  pnr: string;
  status: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  boardingPoint: string;
  droppingPoint: string;
  baseFare: number;
  gstAmount: number;
  convenienceFee: number;
  insuranceFee: number;
  discountAmount: number;
  totalAmount: number;
  trip: {
    travelDate: string;
    departureTime: string;
    arrivalTime: string;
    bus: {
      name: string;
      busNumber: string;
      busType: string;
      imageUrl: string;
      imageFocus: string;
    };
    route: {
      origin: string;
      destination: string;
      boardingPoints: string;
    };
  };
  passengers: {
    id: string;
    seatNumber: string;
    name: string;
    age: number;
    gender: string;
    fare: number;
  }[];
  payment?: {
    razorpayPaymentId: string | null;
    method: string;
    status: string;
  } | null;
  invoice?: {
    invoiceNumber: string;
  } | null;
}

export default function ConfirmationPage() {
  const params = useParams<{ ref: string }>();
  const { toast } = useToast();
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [qrUrl, setQrUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/bookings/${params.ref}`)
      .then((r) => r.json())
      .then(async (json) => {
        if (json.booking) {
          setBooking(json.booking);
          const payload = JSON.stringify({
            ref: json.booking.bookingRef,
            pnr: json.booking.pnr,
            seats: json.booking.passengers.map((p: { seatNumber: string }) => p.seatNumber),
          });
          const dataUrl = await QRCode.toDataURL(payload, { width: 180, margin: 1 });
          setQrUrl(dataUrl);
        }
      })
      .finally(() => setLoading(false));
  }, [params.ref]);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({
        title: `Rethanesh Bus Ticket - ${booking?.bookingRef}`,
        text: `Bus ticket ${booking?.trip.route.origin} to ${booking?.trip.route.destination}`,
        url,
      });
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: "Ticket link copied to clipboard!", type: "success" });
    }
  };

  const handleAddToCalendar = () => {
    if (!booking) return;
    const dateCompact = booking.trip.travelDate.replace(/-/g, "");
    const timeCompact = booking.trip.departureTime.replace(":", "") + "00";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `SUMMARY:Rethanesh Bus: ${booking.trip.route.origin} to ${booking.trip.route.destination}`,
      `DTSTART:${dateCompact}T${timeCompact}`,
      `LOCATION:${booking.boardingPoint}`,
      `DESCRIPTION:Booking ${booking.bookingRef} | PNR ${booking.pnr} | Seats: ${booking.passengers
        .map((p) => p.seatNumber)
        .join(", ")}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Rethanesh-${booking.bookingRef}.ics`;
    a.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface">
        <BookingStepper current="confirmation" />
        <div className="p-16 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-skybrand mx-auto" />
          <p className="text-sm text-slate-500 mt-2">Preparing your ticket &amp; tax invoice...</p>
        </div>
      </div>
    );
  }

  if (!booking) {
    return <div className="p-12 text-center text-navy">Booking not found.</div>;
  }

  const returnDate = addDaysISO(booking.trip.travelDate, 1);

  return (
    <div className="min-h-screen bg-surface pb-16">
      <BookingStepper current="confirmation" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Animated Success Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-navy text-white rounded-2xl p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-center justify-between gap-6 border-b-4 border-redbrand"
        >
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-skybrand">
                Booking Confirmed • E-Ticket Ready
              </span>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold mt-0.5">
                {booking.bookingRef}
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                PNR: <strong className="text-white">{booking.pnr}</strong> • Confirmation sent to{" "}
                {booking.contactEmail} &amp; {booking.contactPhone}
              </p>
            </div>
          </div>

          {qrUrl && (
            <div className="bg-white p-2 rounded-xl shrink-0 text-center">
              <img src={qrUrl} alt="Ticket QR Code" className="h-24 w-24" />
              <span className="text-[10px] font-bold text-navy block mt-0.5">BOARDING QR</span>
            </div>
          )}
        </motion.div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <a
            href={`/api/bookings/${booking.bookingRef}/ticket`}
            className="flex items-center justify-center gap-2 rounded-xl bg-redbrand hover:bg-redbrand-700 text-white font-semibold py-3 px-4 text-xs sm:text-sm shadow-md transition"
          >
            <Download className="h-4 w-4" /> Download Ticket
          </a>
          <a
            href={`/api/bookings/${booking.bookingRef}/invoice`}
            className="flex items-center justify-center gap-2 rounded-xl bg-navy hover:bg-navy-800 text-white font-semibold py-3 px-4 text-xs sm:text-sm shadow-md transition"
          >
            <FileText className="h-4 w-4 text-skybrand" /> Download Bill
          </a>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 hover:border-skybrand text-navy font-semibold py-3 px-4 text-xs sm:text-sm transition"
          >
            <Share2 className="h-4 w-4 text-skybrand" /> Share
          </button>
          <button
            type="button"
            onClick={handleAddToCalendar}
            className="flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 hover:border-skybrand text-navy font-semibold py-3 px-4 text-xs sm:text-sm transition"
          >
            <CalendarPlus className="h-4 w-4 text-skybrand" /> Add to Calendar
          </button>
          <Link
            href={`/booking/search?from=${encodeURIComponent(
              booking.trip.route.destination
            )}&to=${encodeURIComponent(booking.trip.route.origin)}&date=${returnDate}`}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 rounded-xl bg-skybrand hover:bg-skybrand-600 text-white font-semibold py-3 px-4 text-xs sm:text-sm transition"
          >
            <RotateCcw className="h-4 w-4" /> Book Return
          </Link>
        </div>

        {/* Ticket Details Card */}
        <div className="bg-white rounded-2xl shadow-soft border border-slate-100 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Provided Rethanesh Bus Photo */}
            <div className="md:col-span-4 relative min-h-[220px] bg-navy">
              <Image
                src={booking.trip.bus.imageUrl || "/assets/buses.png"}
                alt={booking.trip.bus.name}
                fill
                className="object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/95 to-transparent p-4 text-white">
                <p className="font-heading font-bold text-sm">{booking.trip.bus.name}</p>
                <p className="text-xs text-skybrand">
                  {booking.trip.bus.busNumber} •{" "}
                  {BUS_TYPE_LABELS[booking.trip.bus.busType] || booking.trip.bus.busType}
                </p>
              </div>
            </div>

            <div className="md:col-span-8 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-bold uppercase text-skybrand">Route &amp; Schedule</p>
                  <h2 className="font-heading font-bold text-2xl text-navy">
                    {booking.trip.route.origin} → {booking.trip.route.destination}
                  </h2>
                  <p className="text-sm text-slate-600 flex items-center gap-2 mt-1">
                    <Clock className="h-4 w-4 text-skybrand" />
                    {formatDateDisplay(booking.trip.travelDate)} • Departs{" "}
                    {formatTime12h(booking.trip.departureTime)} • Arrives{" "}
                    {formatTime12h(booking.trip.arrivalTime)}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-slate-500">Total Paid</p>
                  <p className="font-heading font-extrabold text-2xl text-redbrand">
                    {formatINRDecimal(booking.totalAmount)}
                  </p>
                  <p className="text-[11px] text-emerald-600 font-semibold">
                    {booking.payment?.method || "ONLINE"} • {booking.payment?.status || "PAID"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="bg-surface p-3.5 rounded-xl">
                  <p className="text-xs font-bold uppercase text-slate-400">Boarding Point</p>
                  <p className="font-semibold text-navy mt-0.5">{booking.boardingPoint}</p>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(
                      booking.boardingPoint + " " + booking.trip.route.origin
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-skybrand hover:underline mt-1"
                  >
                    <MapPin className="h-3.5 w-3.5" /> View Boarding Map
                  </a>
                </div>
                <div className="bg-surface p-3.5 rounded-xl">
                  <p className="text-xs font-bold uppercase text-slate-400">Dropping Point</p>
                  <p className="font-semibold text-navy mt-0.5">{booking.droppingPoint}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Invoice: {booking.invoice?.invoiceNumber || `INV-${booking.bookingRef}`}
                  </p>
                </div>
              </div>

              {/* Passenger Table */}
              <div>
                <h3 className="font-heading font-bold text-sm text-navy mb-2">
                  Passengers &amp; Seats
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-navy text-white text-xs">
                      <tr>
                        <th className="px-4 py-2.5">Seat</th>
                        <th className="px-4 py-2.5">Passenger Name</th>
                        <th className="px-4 py-2.5">Age / Gender</th>
                        <th className="px-4 py-2.5 text-right">Fare</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {booking.passengers.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-2.5 font-bold text-skybrand">{p.seatNumber}</td>
                          <td className="px-4 py-2.5 font-medium text-navy">{p.name}</td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {p.age} / {p.gender}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-navy">
                            {formatINRDecimal(p.fare)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
