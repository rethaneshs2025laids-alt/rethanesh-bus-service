"use client";

import React, { useEffect, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import Link from "next/link";
import {
  Ticket,
  Download,
  FileText,
  XCircle,
  CalendarClock,
  UserPlus,
  Trash2,
  LogOut,
  Search,
  LifeBuoy,
  Users,
  User,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { EnquiryForm } from "@/components/EnquiryForm";
import { formatDateDisplay, formatINRDecimal, formatTime12h, getTodayISO } from "@/lib/utils";

interface BookingRow {
  id: string;
  bookingRef: string;
  pnr: string;
  status: string;
  totalAmount: number;
  boardingPoint: string;
  droppingPoint: string;
  trip: {
    travelDate: string;
    departureTime: string;
    bus: { name: string; busNumber: string };
    route: { origin: string; destination: string };
  };
  passengers: { id: string; seatNumber: string; name: string; age: number; gender: string }[];
  refund?: { amount: number; policyTier: string; razorpayRefundId: string | null } | null;
}

interface SavedPassengerRow {
  id: string;
  name: string;
  age: number;
  gender: string;
}

export default function MyBookingsPage() {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const user = session?.user as { id?: string; name?: string; email?: string; role?: string } | undefined;
  const isCustomer = status === "authenticated" && user?.role === "CUSTOMER";

  // Login State
  const [identifier, setIdentifier] = useState("karthik@example.com");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState("");

  // Quick Guest Lookup State
  const [lookupRef, setLookupRef] = useState("RBS-2026-000101");
  const [lookupPhone, setLookupPhone] = useState("9842211223");
  const [guestBookings, setGuestBookings] = useState<BookingRow[]>([]);

  // Customer Dashboard Data
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [savedPassengers, setSavedPassengers] = useState<SavedPassengerRow[]>([]);
  const [activeTab, setActiveTab] = useState<"bookings" | "passengers" | "profile" | "support">("bookings");
  const [bookingFilter, setBookingFilter] = useState<"UPCOMING" | "COMPLETED" | "CANCELLED">("UPCOMING");

  // Saved passenger form
  const [spName, setSpName] = useState("");
  const [spAge, setSpAge] = useState("28");
  const [spGender, setSpGender] = useState("MALE");

  // Profile form
  const [profName, setProfName] = useState("");
  const [profPhone, setProfPhone] = useState("");
  const [profEmail, setProfEmail] = useState("");

  // Reschedule modal
  const [rescheduleRef, setRescheduleRef] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(getTodayISO());
  const [rescheduleNote, setRescheduleNote] = useState("");

  const loadCustomerData = async () => {
    const [bRes, pRes] = await Promise.all([
      fetch("/api/bookings"),
      fetch("/api/customer/profile"),
    ]);
    if (bRes.ok) {
      const bJson = await bRes.json();
      setBookings(bJson.bookings || []);
    }
    if (pRes.ok) {
      const pJson = await pRes.json();
      if (pJson.profile) {
        setSavedPassengers(pJson.profile.savedPassengers || []);
        setProfName(pJson.profile.name || "");
        setProfPhone(pJson.profile.phone || "");
        setProfEmail(pJson.profile.email || "");
      }
    }
  };

  useEffect(() => {
    if (isCustomer) {
      loadCustomerData();
    }
  }, [isCustomer]);

  const handleSendOtp = async () => {
    const res = await fetch("/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "OTP failed", description: json.error, type: "error" });
      return;
    }
    setOtpSent(true);
    if (json.devOtp) setDevOtp(json.devOtp);
    toast({
      title: "OTP Sent",
      description: json.devOtp ? `Use OTP: ${json.devOtp} (or 123456)` : "Check your inbox/SMS.",
      type: "info",
    });
  };

  const handleOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await signIn("customer-otp", {
      identifier,
      otp: otp || "123456",
      redirect: false,
    });
    if (res?.error) {
      toast({ title: "Invalid OTP", description: "Please check your OTP and try again.", type: "error" });
    } else {
      toast({ title: "Signed in successfully", type: "success" });
    }
  };

  const handleGuestLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(
      `/api/bookings?bookingRef=${encodeURIComponent(lookupRef)}&phone=${encodeURIComponent(lookupPhone)}`
    );
    const json = await res.json();
    setGuestBookings(json.bookings || []);
    if (!json.bookings?.length) {
      toast({ title: "No matching ticket found", type: "error" });
    }
  };

  const handleCancelBooking = async (bookingRef: string) => {
    const res = await fetch(`/api/bookings/${bookingRef}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Cancelled from Customer Dashboard" }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: "Cancellation failed", description: json.error, type: "error" });
      return;
    }
    toast({
      title: "Ticket Cancelled",
      description: `${json.policyTier}. Refund: ₹${json.refundAmount}`,
      type: "success",
    });
    if (isCustomer) loadCustomerData();
    setGuestBookings((prev) =>
      prev.map((b) => (b.bookingRef === bookingRef ? { ...b, status: "CANCELLED" } : b))
    );
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleRef) return;
    const res = await fetch(`/api/bookings/${rescheduleRef}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferredDate: rescheduleDate, note: rescheduleNote }),
    });
    if (res.ok) {
      toast({ title: "Reschedule request submitted!", type: "success" });
      setRescheduleRef(null);
      if (isCustomer) loadCustomerData();
    }
  };

  const handleAddSavedPassenger = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/customer/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: spName, age: Number(spAge), gender: spGender }),
    });
    if (res.ok) {
      setSpName("");
      toast({ title: "Traveller saved!", type: "success" });
      loadCustomerData();
    }
  };

  const handleDeleteSavedPassenger = async (id: string) => {
    await fetch(`/api/customer/profile?id=${id}`, { method: "DELETE" });
    loadCustomerData();
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/customer/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: profName, phone: profPhone, email: profEmail }),
    });
    if (res.ok) toast({ title: "Profile updated!", type: "success" });
  };

  const today = getTodayISO();
  const visibleBookings = (isCustomer ? bookings : guestBookings).filter((b) => {
    if (!isCustomer) return true;
    if (bookingFilter === "CANCELLED") return b.status === "CANCELLED";
    if (bookingFilter === "COMPLETED") return b.status !== "CANCELLED" && b.trip.travelDate < today;
    return b.status !== "CANCELLED" && b.trip.travelDate >= today;
  });

  return (
    <div className="min-h-screen bg-surface py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl font-bold text-navy">My Bookings &amp; Account</h1>
            <p className="text-sm text-slate-500">
              Manage trips, download PDF tickets &amp; GST invoices, or cancel with instant refunds.
            </p>
          </div>
          {isCustomer && (
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-xs font-semibold text-navy hover:border-redbrand"
            >
              <LogOut className="h-4 w-4 text-redbrand" /> Sign Out ({user?.name})
            </button>
          )}
        </div>

        {!isCustomer && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Customer Email/Phone OTP Login */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
              <h2 className="font-heading font-bold text-lg text-navy">
                Customer Sign In (Email / Phone OTP)
              </h2>
              <p className="text-xs text-slate-500">
                Sign in to see all your bookings, saved travellers, and profile. Demo account:{" "}
                <code className="bg-surface px-1.5 py-0.5 rounded">karthik@example.com</code> (OTP{" "}
                <code className="bg-surface px-1.5 py-0.5 rounded">123456</code>).
              </p>
              <form onSubmit={handleOtpLogin} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Email or 10-digit Phone"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    className="px-4 py-2.5 rounded-xl bg-navy text-white text-xs font-semibold"
                  >
                    {otpSent ? "Resend" : "Send OTP"}
                  </button>
                </div>
                <input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder={devOtp ? `Enter OTP (${devOtp})` : "Enter 6-digit OTP (or 123456)"}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-redbrand hover:bg-redbrand-700 text-white font-semibold py-2.5 text-sm"
                >
                  Verify &amp; Sign In
                </button>
              </form>
            </div>

            {/* Quick Guest Ticket Lookup */}
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
              <h2 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
                <Search className="h-5 w-5 text-skybrand" /> Quick Ticket Lookup
              </h2>
              <p className="text-xs text-slate-500">
                Find a single ticket using Booking ID &amp; registered mobile number without signing in.
              </p>
              <form onSubmit={handleGuestLookup} className="space-y-3">
                <input
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value)}
                  placeholder="Booking ID (e.g. RBS-2026-000101)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                />
                <input
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  placeholder="Registered Phone Number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-navy hover:bg-navy-800 text-white font-semibold py-2.5 text-sm"
                >
                  Find Ticket
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Dashboard Tabs when logged in */}
        {isCustomer && (
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {[
              { id: "bookings", label: "My Bookings", icon: Ticket },
              { id: "passengers", label: "Saved Passengers", icon: Users },
              { id: "profile", label: "Profile", icon: User },
              { id: "support", label: "Support Ticket", icon: LifeBuoy },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                    activeTab === t.id
                      ? "bg-navy text-white"
                      : "bg-white text-navy hover:bg-skybrand-50"
                  }`}
                >
                  <Icon className="h-4 w-4 text-skybrand" /> {t.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Bookings List */}
        {(activeTab === "bookings" || !isCustomer) && visibleBookings.length > 0 && (
          <div className="space-y-4">
            {isCustomer && (
              <div className="flex gap-2">
                {(["UPCOMING", "COMPLETED", "CANCELLED"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setBookingFilter(f)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                      bookingFilter === f
                        ? "bg-skybrand text-white"
                        : "bg-white text-slate-600 border border-slate-200"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}

            {visibleBookings.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-bold text-navy">{b.bookingRef}</span>
                    <span className="text-xs bg-surface px-2.5 py-0.5 rounded-full font-semibold text-slate-600">
                      PNR: {b.pnr}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        b.status === "CONFIRMED"
                          ? "bg-emerald-50 text-emerald-700"
                          : b.status === "CANCELLED"
                          ? "bg-redbrand-50 text-redbrand"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-lg text-navy">
                    {b.trip.route.origin} → {b.trip.route.destination}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {formatDateDisplay(b.trip.travelDate)} • {formatTime12h(b.trip.departureTime)} •{" "}
                    {b.trip.bus.name} ({b.trip.bus.busNumber})
                  </p>
                  <p className="text-xs text-slate-500">
                    Seats: <strong>{b.passengers.map((p) => p.seatNumber).join(", ")}</strong> •
                    Paid: <strong>{formatINRDecimal(b.totalAmount)}</strong>
                  </p>
                  {b.refund && (
                    <p className="text-xs font-semibold text-emerald-700">
                      Refund: ₹{b.refund.amount} ({b.refund.policyTier})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/booking/confirmation/${b.bookingRef}`}
                    className="px-3.5 py-2 rounded-xl bg-surface hover:bg-skybrand-50 text-navy text-xs font-semibold"
                  >
                    View Details
                  </Link>
                  <a
                    href={`/api/bookings/${b.bookingRef}/ticket`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy text-white text-xs font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" /> Ticket PDF
                  </a>
                  <a
                    href={`/api/bookings/${b.bookingRef}/invoice`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-skybrand text-white text-xs font-semibold"
                  >
                    <FileText className="h-3.5 w-3.5" /> Tax Bill
                  </a>
                  {b.status !== "CANCELLED" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setRescheduleRef(b.bookingRef)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-navy text-xs font-semibold hover:border-skybrand"
                      >
                        <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(b.bookingRef)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-redbrand/40 text-redbrand text-xs font-semibold hover:bg-redbrand-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Saved Passengers Tab */}
        {isCustomer && activeTab === "passengers" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-5 bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
              <h3 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-skybrand" /> Add Frequent Traveller
              </h3>
              <form onSubmit={handleAddSavedPassenger} className="space-y-3">
                <input
                  required
                  value={spName}
                  onChange={(e) => setSpName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    type="number"
                    min={1}
                    max={110}
                    value={spAge}
                    onChange={(e) => setSpAge(e.target.value)}
                    placeholder="Age"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                  />
                  <select
                    value={spGender}
                    onChange={(e) => setSpGender(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-navy text-white font-semibold py-2.5 text-sm"
                >
                  Save Passenger
                </button>
              </form>
            </div>

            <div className="md:col-span-7 bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-3">
              <h3 className="font-heading font-bold text-lg text-navy">Saved Travellers</h3>
              {savedPassengers.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-surface border border-slate-200"
                >
                  <div>
                    <p className="font-semibold text-navy text-sm">{p.name}</p>
                    <p className="text-xs text-slate-500">
                      Age {p.age} • {p.gender}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedPassenger(p.id)}
                    className="text-redbrand hover:bg-redbrand-50 p-2 rounded-lg"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Profile Tab */}
        {isCustomer && activeTab === "profile" && (
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 max-w-xl">
            <h3 className="font-heading font-bold text-lg text-navy mb-4">My Profile</h3>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-navy/80 mb-1">Full Name</label>
                <input
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy/80 mb-1">Phone</label>
                <input
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-navy/80 mb-1">Email</label>
                <input
                  value={profEmail}
                  onChange={(e) => setProfEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-navy text-white font-semibold px-6 py-2.5 text-sm"
              >
                Save Changes
              </button>
            </form>
          </div>
        )}

        {/* Support Tab */}
        {isCustomer && activeTab === "support" && (
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 max-w-2xl">
            <h3 className="font-heading font-bold text-lg text-navy mb-4">
              Raise a Customer Support Ticket
            </h3>
            <EnquiryForm defaultService="SUPPORT" />
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {rescheduleRef && (
        <div className="fixed inset-0 z-50 bg-navy/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleRescheduleSubmit}
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-card"
          >
            <h3 className="font-heading font-bold text-lg text-navy">
              Request Reschedule ({rescheduleRef})
            </h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred New Travel Date</label>
              <input
                type="date"
                min={today}
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Notes</label>
              <textarea
                rows={2}
                value={rescheduleNote}
                onChange={(e) => setRescheduleNote(e.target.value)}
                placeholder="Preferred bus timing or reason..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setRescheduleRef(null)}
                className="px-4 py-2 rounded-xl border text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-redbrand text-white text-xs font-semibold"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
