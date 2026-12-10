"use client";

import React, { useEffect, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  LayoutDashboard,
  Bus,
  Ticket,
  Tag,
  MessageSquare,
  Download,
  LogOut,
  Plus,
  ShieldCheck,
  Store,
  XCircle,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { formatINR, formatINRDecimal, getTodayISO } from "@/lib/utils";

interface AdminData {
  kpis: {
    totalRevenue: number;
    totalGstCollected: number;
    bookingsToday: number;
    totalBookings: number;
    occupancyPercent: number;
    pendingEnquiries: number;
    totalRefunded: number;
  };
  topRoutes: { route: string; bookings: number; revenue: number }[];
  revenueSeries: { date: string; revenue: number; bookings: number }[];
  bookings: {
    id: string;
    bookingRef: string;
    pnr: string;
    status: string;
    contactName: string;
    contactPhone: string;
    totalAmount: number;
    gstAmount: number;
    bookingChannel: string;
    trip: { travelDate: string; departureTime: string; route: { origin: string; destination: string }; bus: { name: string } };
    passengers: { seatNumber: string; name: string }[];
    payment?: { method: string; status: string } | null;
  }[];
  tripsToday: {
    id: string;
    travelDate: string;
    departureTime: string;
    arrivalTime: string;
    baseFare: number;
    bus: { id: string; name: string; busNumber: string; totalSeats: number };
    route: { id: string; origin: string; destination: string };
  }[];
  buses: { id: string; name: string; busNumber: string; busType: string; totalSeats: number }[];
  routes: { id: string; origin: string; destination: string; distanceKm: number; durationMins: number }[];
  coupons: { id: string; code: string; description: string; discountType: string; discountValue: number; active: boolean; usageCount: number }[];
  enquiries: { id: string; name: string; phone: string; serviceType: string; routeInfo: string | null; message: string; status: string }[];
}

export default function AdminDashboardPage() {
  const { data: session, status } = useSession();
  const { toast } = useToast();
  const user = session?.user as { name?: string; email?: string; role?: string } | undefined;
  const isAdmin =
    status === "authenticated" &&
    (user?.role === "SUPER_ADMIN" || user?.role === "STAFF" || user?.role === "COUNTER_AGENT");

  const [email, setEmail] = useState("admin@rethaneshbus.com");
  const [password, setPassword] = useState("RethaneshAdmin@2026");
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<
    "overview" | "bookings" | "fleet" | "coupons" | "counter" | "enquiries"
  >("overview");
  const [searchTerm, setSearchTerm] = useState("");

  // Add Trip Form
  const [newTripBus, setNewTripBus] = useState("");
  const [newTripRoute, setNewTripRoute] = useState("");
  const [newTripDate, setNewTripDate] = useState(getTodayISO());
  const [newTripDep, setNewTripDep] = useState("21:45");
  const [newTripArr, setNewTripArr] = useState("05:45");
  const [newTripFare, setNewTripFare] = useState("990");

  // Add Coupon Form
  const [cpCode, setCpCode] = useState("");
  const [cpDesc, setCpDesc] = useState("");
  const [cpType, setCpType] = useState("FLAT");
  const [cpVal, setCpVal] = useState("100");

  // Counter Booking Form
  const [counterTripId, setCounterTripId] = useState("");
  const [counterSeats, setCounterSeats] = useState<{ id: string; seatNumber: string; status: string }[]>([]);
  const [counterSelectedSeatId, setCounterSelectedSeatId] = useState("");
  const [counterName, setCounterName] = useState("");
  const [counterPhone, setCounterPhone] = useState("");
  const [counterEmail, setCounterEmail] = useState("counter@rethaneshbus.com");

  const loadAdminData = async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      const json: AdminData = await res.json();
      setData(json);
      if (json.buses[0] && !newTripBus) setNewTripBus(json.buses[0].id);
      if (json.routes[0] && !newTripRoute) setNewTripRoute(json.routes[0].id);
      if (json.tripsToday[0] && !counterTripId) setCounterTripId(json.tripsToday[0].id);
    }
  };

  useEffect(() => {
    if (isAdmin) loadAdminData();
  }, [isAdmin]);

  useEffect(() => {
    if (counterTripId) {
      fetch(`/api/trips/${counterTripId}/seats?sessionId=admin_counter`)
        .then((r) => r.json())
        .then((j) => {
          const avail = (j.seats || []).filter(
            (s: { status: string }) => s.status === "AVAILABLE"
          );
          setCounterSeats(avail);
          setCounterSelectedSeatId(avail[0]?.id || "");
        });
    }
  }, [counterTripId]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await signIn("admin-credentials", {
      email,
      password,
      redirect: false,
    });
    if (res?.error) {
      toast({ title: "Invalid admin credentials", type: "error" });
    } else {
      toast({ title: "Welcome to Admin Control Center", type: "success" });
    }
  };

  const handleAdminAction = async (payload: Record<string, unknown>, successMsg: string) => {
    const res = await fetch("/api/admin/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast({ title: successMsg, type: "success" });
      loadAdminData();
    } else {
      toast({ title: "Operation failed", type: "error" });
    }
  };

  const handleCounterBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterTripId || !counterSelectedSeatId) return;
    const trip = data?.tripsToday.find((t) => t.id === counterTripId);
    const res = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tripId: counterTripId,
        sessionId: `counter_${Date.now()}`,
        boardingPoint: `${trip?.route.origin || "Main"} Boarding Point`,
        droppingPoint: `${trip?.route.destination || "Main"} Dropping Point`,
        contactName: counterName,
        contactPhone: counterPhone,
        contactEmail: counterEmail,
        passengers: [{ seatId: counterSelectedSeatId, name: counterName, age: 30, gender: "MALE" }],
        payAtCounter: true,
        bookingChannel: "COUNTER",
      }),
    });
    const json = await res.json();
    if (res.ok) {
      toast({
        title: `Counter Booking Confirmed: ${json.bookingRef}`,
        description: `PNR: ${json.pnr}`,
        type: "success",
      });
      setCounterName("");
      setCounterPhone("");
      loadAdminData();
    } else {
      toast({ title: "Counter booking failed", description: json.error, type: "error" });
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 shadow-card max-w-md w-full border border-slate-100 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-navy text-skybrand flex items-center justify-center">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-heading font-bold text-xl text-navy">Admin Control Center</h1>
              <p className="text-xs text-slate-500">Rethanesh Bus Service Operations</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-navy/80 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-navy/80 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-navy hover:bg-navy-800 text-white font-semibold py-3 text-sm"
            >
              Sign In to Admin Dashboard
            </button>
          </form>
          <p className="text-[11px] text-slate-400 text-center">
            Demo Credentials pre-filled from seed: admin@rethaneshbus.com
          </p>
        </div>
      </div>
    );
  }

  const filteredBookings = (data?.bookings || []).filter(
    (b) =>
      b.bookingRef.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.contactPhone.includes(searchTerm) ||
      b.pnr.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-surface pb-16">
      <div className="bg-navy text-white py-6 px-4 sm:px-8 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-skybrand">
              Operations &amp; Revenue Portal
            </span>
            <h1 className="font-heading text-2xl font-bold">Rethanesh Admin Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/api/admin/manage?export=bookings-csv"
              className="inline-flex items-center gap-1.5 rounded-xl bg-skybrand hover:bg-skybrand-600 text-white text-xs font-semibold px-4 py-2.5"
            >
              <Download className="h-4 w-4" /> Export GST / Bookings CSV
            </a>
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold px-4 py-2.5"
            >
              <LogOut className="h-4 w-4 text-redbrand" /> Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        {/* Nav Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "overview", label: "Overview & Analytics", icon: LayoutDashboard },
            { id: "bookings", label: "Bookings & Refunds", icon: Ticket },
            { id: "fleet", label: "Fleet, Routes & Trips", icon: Bus },
            { id: "coupons", label: "Coupons & Pricing", icon: Tag },
            { id: "counter", label: "Counter Booking", icon: Store },
            { id: "enquiries", label: "Enquiries Inbox", icon: MessageSquare },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                  tab === t.id
                    ? "bg-navy text-white shadow-sm"
                    : "bg-white text-navy hover:bg-skybrand-50"
                }`}
              >
                <Icon className="h-4 w-4 text-skybrand" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && data && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total Confirmed Revenue", val: formatINR(data.kpis.totalRevenue) },
                { label: "GST Collected (5%)", val: formatINRDecimal(data.kpis.totalGstCollected) },
                { label: "Today's Occupancy", val: `${data.kpis.occupancyPercent}%` },
                { label: "Open Enquiries", val: String(data.kpis.pendingEnquiries) },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white rounded-2xl p-5 shadow-soft border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                  <p className="font-heading font-extrabold text-2xl text-navy mt-1">{kpi.val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100">
                <h3 className="font-heading font-bold text-base text-navy mb-4">
                  Revenue by Travel Date
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.revenueSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#19A7E8" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100">
                <h3 className="font-heading font-bold text-base text-navy mb-4">
                  Top Performing Routes
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.topRoutes} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="route" type="category" width={145} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#0B1F4B" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {tab === "bookings" && data && (
          <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading font-bold text-lg text-navy">
                All Bookings ({filteredBookings.length})
              </h2>
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search Ref, PNR, Name or Phone..."
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-surface text-sm w-64"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-navy text-white text-xs">
                  <tr>
                    <th className="px-4 py-3">Booking / PNR</th>
                    <th className="px-4 py-3">Passenger</th>
                    <th className="px-4 py-3">Route &amp; Date</th>
                    <th className="px-4 py-3">Seats</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-navy">{b.bookingRef}</p>
                        <p className="text-xs text-slate-400">{b.pnr} • {b.bookingChannel}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-navy">{b.contactName}</p>
                        <p className="text-xs text-slate-500">{b.contactPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold">{b.trip.route.origin} → {b.trip.route.destination}</p>
                        <p className="text-slate-500">{b.trip.travelDate} • {b.trip.departureTime}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-skybrand">
                        {b.passengers.map((p) => p.seatNumber).join(", ")}
                      </td>
                      <td className="px-4 py-3 font-bold">{formatINRDecimal(b.totalAmount)}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-surface text-navy">
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 flex gap-2">
                        <a
                          href={`/api/bookings/${b.bookingRef}/ticket`}
                          className="text-xs font-semibold text-skybrand hover:underline"
                        >
                          Ticket
                        </a>
                        {b.status !== "CANCELLED" && (
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/bookings/${b.bookingRef}/cancel`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ reason: "Cancelled by Admin" }),
                              });
                              toast({ title: "Booking cancelled & refunded", type: "success" });
                              loadAdminData();
                            }}
                            className="text-xs font-semibold text-redbrand hover:underline inline-flex items-center gap-0.5"
                          >
                            <XCircle className="h-3 w-3" /> Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* FLEET & SCHEDULES TAB */}
        {tab === "fleet" && data && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
              <h3 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
                <Plus className="h-5 w-5 text-redbrand" /> Schedule New Trip
              </h3>
              <div className="space-y-3">
                <select
                  value={newTripBus}
                  onChange={(e) => setNewTripBus(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                >
                  {data.buses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.busNumber})
                    </option>
                  ))}
                </select>
                <select
                  value={newTripRoute}
                  onChange={(e) => setNewTripRoute(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                >
                  {data.routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.origin} → {r.destination}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={newTripDate}
                  onChange={(e) => setNewTripDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={newTripDep}
                    onChange={(e) => setNewTripDep(e.target.value)}
                    placeholder="Dep 21:30"
                    className="px-3 py-2 rounded-xl border text-sm"
                  />
                  <input
                    value={newTripArr}
                    onChange={(e) => setNewTripArr(e.target.value)}
                    placeholder="Arr 06:00"
                    className="px-3 py-2 rounded-xl border text-sm"
                  />
                  <input
                    type="number"
                    value={newTripFare}
                    onChange={(e) => setNewTripFare(e.target.value)}
                    placeholder="Fare ₹"
                    className="px-3 py-2 rounded-xl border text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleAdminAction(
                      {
                        action: "CREATE_TRIP",
                        busId: newTripBus,
                        routeId: newTripRoute,
                        travelDate: newTripDate,
                        departureTime: newTripDep,
                        arrivalTime: newTripArr,
                        arrivalNextDay: true,
                        baseFare: Number(newTripFare),
                      },
                      "New trip scheduled!"
                    )
                  }
                  className="w-full rounded-xl bg-navy text-white font-semibold py-2.5 text-sm"
                >
                  Add Trip Schedule
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-3">
              <h3 className="font-heading font-bold text-lg text-navy">
                Today&apos;s Scheduled Trips ({data.tripsToday.length})
              </h3>
              <div className="space-y-2.5 max-h-96 overflow-y-auto">
                {data.tripsToday.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-surface border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-sm text-navy">
                        {t.route.origin} → {t.route.destination} ({t.departureTime})
                      </p>
                      <p className="text-xs text-slate-500">
                        {t.bus.name} ({t.bus.busNumber})
                      </p>
                    </div>
                    <span className="font-bold text-navy">{formatINR(t.baseFare)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* COUPONS TAB */}
        {tab === "coupons" && data && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-4 bg-white rounded-2xl p-6 shadow-soft space-y-3">
              <h3 className="font-heading font-bold text-lg text-navy">Create Coupon</h3>
              <input
                value={cpCode}
                onChange={(e) => setCpCode(e.target.value)}
                placeholder="CODE (e.g. PONGAL15)"
                className="w-full px-3 py-2 rounded-xl border text-sm uppercase"
              />
              <input
                value={cpDesc}
                onChange={(e) => setCpDesc(e.target.value)}
                placeholder="Description"
                className="w-full px-3 py-2 rounded-xl border text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cpType}
                  onChange={(e) => setCpType(e.target.value)}
                  className="px-3 py-2 rounded-xl border text-sm"
                >
                  <option value="FLAT">Flat ₹</option>
                  <option value="PERCENT">Percent %</option>
                </select>
                <input
                  type="number"
                  value={cpVal}
                  onChange={(e) => setCpVal(e.target.value)}
                  className="px-3 py-2 rounded-xl border text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  handleAdminAction(
                    {
                      action: "CREATE_COUPON",
                      code: cpCode,
                      description: cpDesc,
                      discountType: cpType,
                      discountValue: Number(cpVal),
                    },
                    "Coupon created!"
                  )
                }
                className="w-full rounded-xl bg-redbrand text-white font-semibold py-2.5 text-sm"
              >
                Save Coupon
              </button>
            </div>

            <div className="md:col-span-8 bg-white rounded-2xl p-6 shadow-soft space-y-3">
              <h3 className="font-heading font-bold text-lg text-navy">Active &amp; Past Coupons</h3>
              {data.coupons.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl bg-surface flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-navy text-sm">{c.code}</p>
                    <p className="text-xs text-slate-500">
                      {c.description} • Used {c.usageCount} times
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleAdminAction(
                        { action: "TOGGLE_COUPON", couponId: c.id, active: !c.active },
                        `Coupon ${c.active ? "paused" : "activated"}`
                      )
                    }
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      c.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {c.active ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COUNTER BOOKING TAB */}
        {tab === "counter" && data && (
          <div className="bg-white rounded-2xl p-6 shadow-soft max-w-2xl space-y-4">
            <h2 className="font-heading font-bold text-lg text-navy">
              Offline / Counter Ticket Issuance
            </h2>
            <form onSubmit={handleCounterBook} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Select Trip</label>
                <select
                  value={counterTripId}
                  onChange={(e) => setCounterTripId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-sm"
                >
                  {data.tripsToday.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.route.origin} → {t.route.destination} ({t.departureTime}) - {t.bus.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Select Available Seat</label>
                <select
                  value={counterSelectedSeatId}
                  onChange={(e) => setCounterSelectedSeatId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-sm"
                >
                  {counterSeats.map((s) => (
                    <option key={s.id} value={s.id}>
                      Seat {s.seatNumber}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={counterName}
                  onChange={(e) => setCounterName(e.target.value)}
                  placeholder="Passenger Name"
                  className="px-3.5 py-2.5 rounded-xl border bg-surface text-sm"
                />
                <input
                  required
                  value={counterPhone}
                  onChange={(e) => setCounterPhone(e.target.value)}
                  placeholder="10-digit Phone"
                  className="px-3.5 py-2.5 rounded-xl border bg-surface text-sm"
                />
              </div>
              <input
                type="email"
                value={counterEmail}
                onChange={(e) => setCounterEmail(e.target.value)}
                placeholder="Email"
                className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-redbrand hover:bg-redbrand-700 text-white font-semibold px-6 py-3 text-sm"
              >
                Issue Counter Ticket (Cash Paid)
              </button>
            </form>
          </div>
        )}

        {/* ENQUIRIES INBOX TAB */}
        {tab === "enquiries" && data && (
          <div className="bg-white rounded-2xl p-6 shadow-soft space-y-3">
            <h2 className="font-heading font-bold text-lg text-navy">
              Customer Enquiries &amp; Charter Requests ({data.enquiries.length})
            </h2>
            {data.enquiries.map((eq) => (
              <div
                key={eq.id}
                className="p-4 rounded-xl bg-surface border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-navy text-sm">{eq.name}</span>
                    <span className="text-xs text-skybrand font-semibold">{eq.serviceType}</span>
                    <span className="text-xs text-slate-500">• {eq.phone}</span>
                  </div>
                  {eq.routeInfo && (
                    <p className="text-xs font-medium text-navy/80 mt-0.5">{eq.routeInfo}</p>
                  )}
                  <p className="text-sm text-slate-600 mt-1">{eq.message}</p>
                </div>

                <select
                  value={eq.status}
                  onChange={(e) =>
                    handleAdminAction(
                      { action: "UPDATE_ENQUIRY", enquiryId: eq.id, status: e.target.value },
                      "Enquiry status updated"
                    )
                  }
                  className="px-3 py-2 rounded-xl border bg-white text-xs font-semibold"
                >
                  <option value="NEW">NEW</option>
                  <option value="IN_PROGRESS">IN PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
