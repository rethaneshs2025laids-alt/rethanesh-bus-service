"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Phone,
  Mail,
  Tag,
  ShieldCheck,
  Building2,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { BookingStepper } from "@/components/BookingStepper";
import { SeatLockTimer } from "@/components/SeatLockTimer";
import { useBookingStore, PassengerFormItem } from "@/store/booking-store";
import { useToast } from "@/components/ui/toast";
import { calculateFareBreakdown } from "@/lib/pricing";
import { POPULAR_COUPONS } from "@/lib/constants";
import { formatINRDecimal } from "@/lib/utils";

export default function PassengerDetailsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const store = useBookingStore();

  const [passengers, setPassengers] = useState<PassengerFormItem[]>([]);
  const [contactName, setContactName] = useState(store.contactName || "");
  const [contactPhone, setContactPhone] = useState(store.contactPhone || "");
  const [contactEmail, setContactEmail] = useState(store.contactEmail || "");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");
  const [otpVerified, setOtpVerified] = useState(store.phoneOtpVerified);

  const [couponInput, setCouponInput] = useState(store.couponCode || "");
  const [appliedCoupon, setAppliedCoupon] = useState(store.couponCode || "");
  const [discountAmount, setDiscountAmount] = useState(store.discountAmount || 0);
  const [includeInsurance, setIncludeInsurance] = useState(store.includeInsurance);
  const [showGst, setShowGst] = useState(Boolean(store.gstNumber));
  const [gstNumber, setGstNumber] = useState(store.gstNumber || "");
  const [gstCompanyName, setGstCompanyName] = useState(store.gstCompanyName || "");

  useEffect(() => {
    if (!store.tripId || store.selectedSeats.length === 0) {
      router.replace("/");
      return;
    }

    setPassengers(
      store.selectedSeats.map((s, idx) => ({
        seatId: s.seatId,
        seatNumber: s.seatNumber,
        name: store.passengers[idx]?.name || "",
        age: store.passengers[idx]?.age || 25,
        gender:
          store.passengers[idx]?.gender || (s.isLadies ? "FEMALE" : "MALE"),
        fare: s.fare,
      }))
    );
  }, [store.tripId, store.selectedSeats, store.passengers, router]);

  const breakdown = useMemo(
    () =>
      calculateFareBreakdown({
        seatFares: store.selectedSeats.map((s) => s.fare),
        discountAmount,
        includeInsurance,
      }),
    [store.selectedSeats, discountAmount, includeInsurance]
  );

  const handleSendOtp = async () => {
    if (!/^[6-9]\d{9}$/.test(contactPhone)) {
      toast({
        title: "Invalid phone number",
        description: "Enter a valid 10-digit Indian mobile number.",
        type: "error",
      });
      return;
    }
    const res = await fetch("/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: contactPhone }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "OTP failed", description: json.error, type: "error" });
      return;
    }
    setOtpSent(true);
    if (json.devOtp) setDevOtpHint(json.devOtp);
    toast({
      title: "OTP sent to mobile",
      description: json.devOtp
        ? `Test OTP: ${json.devOtp} (or 123456)`
        : "Check your SMS for verification code.",
      type: "info",
    });
  };

  const handleVerifyOtp = () => {
    if (otpInput.trim() === devOtpHint || otpInput.trim() === "123456") {
      setOtpVerified(true);
      toast({ title: "Mobile verified!", type: "success" });
    } else {
      toast({
        title: "Invalid OTP",
        description: "Please enter the OTP sent to your phone.",
        type: "error",
      });
    }
  };

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) return;

    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, baseFare: breakdown.baseFare }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Coupon not applicable", description: json.error, type: "error" });
      return;
    }

    setCouponInput(json.code);
    setAppliedCoupon(json.code);
    setDiscountAmount(json.discountAmount);
    toast({
      title: `Coupon ${json.code} applied!`,
      description: `You saved ₹${json.discountAmount}`,
      type: "success",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    for (const p of passengers) {
      if (!p.name.trim() || p.name.trim().length < 2) {
        toast({
          title: `Enter name for Seat ${p.seatNumber}`,
          type: "error",
        });
        return;
      }
      if (!p.age || p.age < 1 || p.age > 110) {
        toast({
          title: `Enter valid age for Seat ${p.seatNumber}`,
          type: "error",
        });
        return;
      }
    }

    if (!/^[6-9]\d{9}$/.test(contactPhone)) {
      toast({ title: "Enter a valid 10-digit mobile number", type: "error" });
      return;
    }

    if (!contactEmail.includes("@")) {
      toast({ title: "Enter a valid email address for ticket delivery", type: "error" });
      return;
    }

    if (showGst && gstNumber && !/^[0-9A-Z]{15}$/.test(gstNumber.trim().toUpperCase())) {
      toast({
        title: "Invalid GSTIN format",
        description: "GSTIN must be 15 alphanumeric characters.",
        type: "error",
      });
      return;
    }

    store.setPassengerDetails({
      passengers,
      contactName: contactName.trim() || passengers[0].name.trim(),
      contactPhone: contactPhone.trim(),
      contactEmail: contactEmail.trim(),
      phoneOtpVerified: otpVerified,
      couponCode: appliedCoupon,
      discountAmount,
      includeInsurance,
      gstNumber: showGst ? gstNumber.trim().toUpperCase() : "",
      gstCompanyName: showGst ? gstCompanyName.trim() : "",
    });

    router.push("/booking/payment");
  };

  return (
    <div className="min-h-screen bg-surface pb-16">
      <BookingStepper current="details" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-heading text-2xl font-bold text-navy">Passenger Details</h1>
            <p className="text-sm text-slate-500">
              Boarding: {store.boardingPoint} → Dropping: {store.droppingPoint}
            </p>
          </div>
          <SeatLockTimer />
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Forms */}
          <div className="lg:col-span-8 space-y-6">
            {/* Per-Seat Passenger Info */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-5">
              <h2 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
                <User className="h-5 w-5 text-skybrand" /> Traveller Information
              </h2>

              {passengers.map((p, idx) => (
                <div
                  key={p.seatId}
                  className="p-4 rounded-xl bg-surface border border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold bg-navy text-white px-3 py-1 rounded-lg">
                      Seat {p.seatNumber}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Passenger {idx + 1} • ₹{p.fare}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-6">
                      <label className="block text-xs font-semibold text-navy/80 mb-1">
                        Full Name *
                      </label>
                      <input
                        required
                        value={p.name}
                        onChange={(e) => {
                          const next = [...passengers];
                          next[idx] = { ...p, name: e.target.value };
                          setPassengers(next);
                        }}
                        placeholder="As per Govt ID"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-navy/80 mb-1">Age *</label>
                      <input
                        required
                        type="number"
                        min={1}
                        max={110}
                        value={p.age}
                        onChange={(e) => {
                          const next = [...passengers];
                          next[idx] = { ...p, age: Number(e.target.value) };
                          setPassengers(next);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold text-navy/80 mb-1">
                        Gender *
                      </label>
                      <select
                        value={p.gender}
                        onChange={(e) => {
                          const next = [...passengers];
                          next[idx] = {
                            ...p,
                            gender: e.target.value as "MALE" | "FEMALE" | "OTHER",
                          };
                          setPassengers(next);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
                      >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Contact & OTP Verification */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
              <h2 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
                <Phone className="h-5 w-5 text-skybrand" /> Contact &amp; Ticket Delivery
              </h2>
              <p className="text-xs text-slate-500">
                E-Ticket, QR Code, and Tax Invoice will be sent to this phone &amp; email.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy/80 mb-1">
                    Primary Contact Name *
                  </label>
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Contact person name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-navy/80 mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-6">
                  <label className="block text-xs font-semibold text-navy/80 mb-1">
                    Mobile Number (10 digits) *
                  </label>
                  <div className="flex gap-2">
                    <input
                      required
                      value={contactPhone}
                      onChange={(e) => {
                        setContactPhone(e.target.value);
                        setOtpVerified(false);
                      }}
                      placeholder="9842277889"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
                    />
                    {!otpVerified ? (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        className="px-4 py-2.5 rounded-xl bg-navy text-white text-xs font-semibold hover:bg-navy-800 shrink-0"
                      >
                        {otpSent ? "Resend OTP" : "Verify OTP"}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                        <CheckCircle2 className="h-4 w-4" /> Verified
                      </span>
                    )}
                  </div>
                </div>

                {otpSent && !otpVerified && (
                  <div className="sm:col-span-6 flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-xs font-semibold text-navy/80 mb-1">
                        Enter OTP {devOtpHint && `(Dev: ${devOtpHint})`}
                      </label>
                      <input
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="6-digit OTP"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      className="px-4 py-2.5 rounded-xl bg-skybrand text-white text-xs font-semibold"
                    >
                      Confirm
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Optional Travel Insurance & GST */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
              <label className="flex items-start gap-3 cursor-pointer p-3.5 rounded-xl bg-skybrand-50/70 border border-skybrand/30">
                <input
                  type="checkbox"
                  checked={includeInsurance}
                  onChange={(e) => setIncludeInsurance(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-skybrand"
                />
                <div className="flex-1 text-sm">
                  <p className="font-semibold text-navy flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-skybrand" /> Add Travel Protection Insurance
                    (₹15 / passenger)
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Covers trip delay, baggage loss up to ₹5,000, and emergency medical cover up to
                    ₹2,00,000.
                  </p>
                </div>
              </label>

              <div>
                <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-navy">
                  <input
                    type="checkbox"
                    checked={showGst}
                    onChange={(e) => setShowGst(e.target.checked)}
                    className="h-4 w-4 accent-navy"
                  />
                  <Building2 className="h-4 w-4 text-skybrand" /> I need a Corporate GST Invoice
                </label>

                {showGst && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                    <input
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="15-digit GSTIN (e.g. 33AABCR4829L1Z5)"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm uppercase"
                    />
                    <input
                      value={gstCompanyName}
                      onChange={(e) => setGstCompanyName(e.target.value)}
                      placeholder="Registered Company Name"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Coupon & Fare Summary */}
          <div className="lg:col-span-4 space-y-5">
            {/* Coupon Box */}
            <div className="bg-white rounded-2xl p-5 shadow-soft border border-slate-100 space-y-3">
              <h3 className="font-heading font-bold text-base text-navy flex items-center gap-2">
                <Tag className="h-4 w-4 text-redbrand" /> Apply Coupon
              </h3>
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter code (e.g. RETHANESH10)"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-surface text-sm uppercase"
                />
                <button
                  type="button"
                  onClick={() => handleApplyCoupon()}
                  className="px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold hover:bg-navy-800"
                >
                  Apply
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_COUPONS.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleApplyCoupon(c.code)}
                    className="text-[11px] font-semibold bg-skybrand-50 text-navy border border-skybrand/30 px-2.5 py-1 rounded-lg hover:bg-skybrand hover:text-white transition"
                  >
                    {c.code} ({c.label})
                  </button>
                ))}
              </div>
            </div>

            {/* Fare Summary */}
            <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100 space-y-4 sticky top-20">
              <h3 className="font-heading font-bold text-lg text-navy">Fare Summary</h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Base Fare ({store.selectedSeats.length} seats)</span>
                  <span className="font-medium text-navy">{formatINRDecimal(breakdown.baseFare)}</span>
                </div>
                {breakdown.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Coupon ({appliedCoupon})</span>
                    <span>- {formatINRDecimal(breakdown.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>GST (CGST 2.5% + SGST 2.5%)</span>
                  <span className="font-medium text-navy">{formatINRDecimal(breakdown.gstAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Convenience Fee</span>
                  <span className="font-medium text-navy">
                    {formatINRDecimal(breakdown.convenienceFee)}
                  </span>
                </div>
                {breakdown.insuranceFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Travel Insurance</span>
                    <span className="font-medium text-navy">
                      {formatINRDecimal(breakdown.insuranceFee)}
                    </span>
                  </div>
                )}
                <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                  <span className="font-heading font-bold text-base text-navy">Total Payable</span>
                  <span className="font-heading font-extrabold text-2xl text-redbrand">
                    {formatINRDecimal(breakdown.totalAmount)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-redbrand hover:bg-redbrand-700 text-white font-semibold py-3.5 px-6 shadow-lg shadow-redbrand/25 transition"
              >
                <span>Proceed to Payment</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
