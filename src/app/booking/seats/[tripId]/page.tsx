"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowRight,
  Disc,
  MapPin,
  Clock,
  ShieldAlert,
  Loader2,
} from "lucide-react";
import { BookingStepper } from "@/components/BookingStepper";
import { useBookingStore } from "@/store/booking-store";
import { useToast } from "@/components/ui/toast";
import { BUS_TYPE_LABELS, MAX_SEATS_PER_BOOKING } from "@/lib/constants";
import { formatDateDisplay, formatINR, formatTime12h } from "@/lib/utils";

interface SeatItem {
  id: string;
  seatNumber: string;
  deck: "LOWER" | "UPPER";
  row: number;
  col: number;
  seatType: "SEATER" | "SLEEPER";
  isLadies: boolean;
  isWindow: boolean;
  fare: number;
  status: "AVAILABLE" | "BOOKED" | "LOCKED_OTHER" | "LOCKED_SELF";
}

interface TripDetail {
  id: string;
  travelDate: string;
  departureTime: string;
  arrivalTime: string;
  baseFare: number;
  bus: {
    name: string;
    busNumber: string;
    busType: string;
    layoutType: "2X2_SEATER" | "2P1_SLEEPER";
    imageUrl: string;
    imageFocus: string;
  };
  route: {
    origin: string;
    destination: string;
    boardingPoints: { name: string; address: string; timeOffsetMins: number }[];
    droppingPoints: { name: string; address: string; timeOffsetMins: number }[];
  };
}

export default function SeatSelectionPage() {
  const params = useParams<{ tripId: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const { sessionId, setTrip, setSelection } = useBookingStore();

  const [trip, setTripDetail] = useState<TripDetail | null>(null);
  const [seats, setSeats] = useState<SeatItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeDeck, setActiveDeck] = useState<"LOWER" | "UPPER">("LOWER");
  const [boardingPoint, setBoardingPoint] = useState("");
  const [droppingPoint, setDroppingPoint] = useState("");
  const [loading, setLoading] = useState(true);
  const [locking, setLocking] = useState(false);

  useEffect(() => {
    setTrip(params.tripId);
    fetch(`/api/trips/${params.tripId}/seats?sessionId=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) throw new Error(json.error);
        setTripDetail(json.trip);
        setSeats(json.seats || []);
        setBoardingPoint(json.trip.route.boardingPoints[0]?.name || json.trip.route.origin);
        setDroppingPoint(json.trip.route.droppingPoints[0]?.name || json.trip.route.destination);

        const preLocked = (json.seats || [])
          .filter((s: SeatItem) => s.status === "LOCKED_SELF")
          .map((s: SeatItem) => s.id);
        if (preLocked.length > 0) setSelectedIds(preLocked);
      })
      .catch((err) => {
        toast({
          title: "Error loading seats",
          description: err.message,
          type: "error",
        });
      })
      .finally(() => setLoading(false));
  }, [params.tripId, sessionId, setTrip, toast]);

  const toggleSeat = (seat: SeatItem) => {
    if (seat.status === "BOOKED" || seat.status === "LOCKED_OTHER") return;

    setSelectedIds((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      }
      if (prev.length >= MAX_SEATS_PER_BOOKING) {
        toast({
          title: `Maximum ${MAX_SEATS_PER_BOOKING} seats allowed`,
          description: "You can book up to 6 seats per transaction.",
          type: "error",
        });
        return prev;
      }
      return [...prev, seat.id];
    });
  };

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedIds.includes(s.id)),
    [seats, selectedIds]
  );

  const subtotal = selectedSeats.reduce((sum, s) => sum + s.fare, 0);

  const handleContinue = async () => {
    if (selectedSeats.length === 0) {
      toast({
        title: "No seat selected",
        description: "Please select at least 1 seat to continue.",
        type: "error",
      });
      return;
    }

    setLocking(true);
    try {
      const res = await fetch("/api/seats/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: params.tripId,
          seatIds: selectedSeats.map((s) => s.id),
          sessionId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not lock seats");

      setSelection({
        tripId: params.tripId,
        seats: selectedSeats.map((s) => ({
          seatId: s.id,
          seatNumber: s.seatNumber,
          seatType: s.seatType,
          deck: s.deck,
          isLadies: s.isLadies,
          fare: s.fare,
        })),
        boardingPoint,
        droppingPoint,
        lockExpiresAt: json.expiresAt,
      });

      toast({
        title: "Seats locked for 10 minutes",
        description: "Complete passenger details & payment before timer expires.",
        type: "success",
      });
      router.push("/booking/details");
    } catch (err) {
      toast({
        title: "Seat lock conflict",
        description: err instanceof Error ? err.message : "Please choose another seat.",
        type: "error",
      });
    } finally {
      setLocking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface">
        <BookingStepper current="seats" />
        <div className="max-w-6xl mx-auto p-10 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-skybrand mx-auto" />
          <p className="text-sm text-slate-600 mt-3">Loading live seat map...</p>
        </div>
      </div>
    );
  }

  if (!trip) {
    return <div className="p-10 text-center text-navy">Trip not found.</div>;
  }

  const isSleeper = trip.bus.layoutType === "2P1_SLEEPER";
  const deckSeats = seats.filter((s) => (isSleeper ? s.deck === activeDeck : true));
  const rows = Array.from(new Set(deckSeats.map((s) => s.row))).sort((a, b) => a - b);

  return (
    <div className="min-h-screen bg-surface pb-16">
      <BookingStepper current="seats" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Trip Banner */}
        <div className="bg-navy text-white rounded-2xl p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-soft">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-24 rounded-xl overflow-hidden shrink-0 border border-white/20">
              <Image
                src={trip.bus.imageUrl || "/assets/buses.png"}
                alt={trip.bus.name}
                fill
                className="object-cover object-center"
              />
            </div>
            <div>
              <h1 className="font-heading font-bold text-lg sm:text-xl">
                {trip.route.origin} → {trip.route.destination}
              </h1>
              <p className="text-xs sm:text-sm text-skybrand">
                {trip.bus.name} ({BUS_TYPE_LABELS[trip.bus.busType] || trip.bus.busType})
              </p>
              <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-2">
                <Clock className="h-3.5 w-3.5" />
                {formatDateDisplay(trip.travelDate)} • {formatTime12h(trip.departureTime)}
              </p>
            </div>
          </div>

          <div className="bg-white/10 rounded-xl px-4 py-2 text-xs text-slate-200 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-skybrand shrink-0" />
            <span>Seats lock for 10 mins upon Continue</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Interactive Seat Layout */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 shadow-soft border border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <h2 className="font-heading font-bold text-lg text-navy">
                Select Your {isSleeper ? "Berths" : "Seats"} (Max {MAX_SEATS_PER_BOOKING})
              </h2>

              {isSleeper && (
                <div className="inline-flex rounded-xl bg-surface p-1 border border-slate-200">
                  {(["LOWER", "UPPER"] as const).map((deck) => (
                    <button
                      key={deck}
                      type="button"
                      onClick={() => setActiveDeck(deck)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                        activeDeck === deck
                          ? "bg-navy text-white shadow-sm"
                          : "text-navy/70 hover:text-navy"
                      }`}
                    >
                      {deck} DECK
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 text-xs mb-6 pb-4 border-b border-slate-100">
              <span className="flex items-center gap-1.5">
                <span className="h-5 w-5 rounded-md border-2 border-slate-300 bg-white inline-block" />
                Available
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-5 w-5 rounded-md bg-skybrand inline-block" />
                Selected
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-5 w-5 rounded-md bg-slate-300 inline-block" />
                Booked / Locked
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-5 w-5 rounded-md bg-pink-100 border-2 border-pink-400 inline-block" />
                Ladies Only
              </span>
            </div>

            {/* Bus Cabin Container */}
            <div className="max-w-md mx-auto rounded-3xl border-2 border-slate-200 bg-surface p-5">
              {/* Driver Row */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-dashed border-slate-300">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {isSleeper ? `${activeDeck} DECK FRONT` : "FRONT ENTRANCE"}
                </span>
                {(!isSleeper || activeDeck === "LOWER") && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-navy bg-white px-3 py-1 rounded-full border border-slate-200">
                    <Disc className="h-4 w-4 text-navy" /> Driver
                  </div>
                )}
              </div>

              {/* Seat Rows */}
              <div className="space-y-3">
                {rows.map((rowNum) => {
                  const rowSeats = deckSeats
                    .filter((s) => s.row === rowNum)
                    .sort((a, b) => a.col - b.col);

                  if (isSleeper) {
                    // 2+1 Sleeper: col 1 & 2 on left, aisle, col 3 on right
                    const left = rowSeats.filter((s) => s.col <= 2);
                    const right = rowSeats.filter((s) => s.col === 3);
                    return (
                      <div key={rowNum} className="grid grid-cols-7 gap-2 items-center">
                        <div className="col-span-4 grid grid-cols-2 gap-2">
                          {left.map((s) => (
                            <SeatButton
                              key={s.id}
                              seat={s}
                              selected={selectedIds.includes(s.id)}
                              onToggle={toggleSeat}
                              isSleeper
                            />
                          ))}
                        </div>
                        <div className="col-span-1 text-center text-[10px] text-slate-400">
                          •
                        </div>
                        <div className="col-span-2">
                          {right.map((s) => (
                            <SeatButton
                              key={s.id}
                              seat={s}
                              selected={selectedIds.includes(s.id)}
                              onToggle={toggleSeat}
                              isSleeper
                            />
                          ))}
                        </div>
                      </div>
                    );
                  }

                  // 2x2 Seater: col 1 & 2 left, aisle, col 3 & 4 right
                  const left = rowSeats.filter((s) => s.col <= 2);
                  const right = rowSeats.filter((s) => s.col >= 3);
                  return (
                    <div key={rowNum} className="grid grid-cols-9 gap-2 items-center">
                      <div className="col-span-4 grid grid-cols-2 gap-2">
                        {left.map((s) => (
                          <SeatButton
                            key={s.id}
                            seat={s}
                            selected={selectedIds.includes(s.id)}
                            onToggle={toggleSeat}
                          />
                        ))}
                      </div>
                      <div className="col-span-1 text-center text-[10px] text-slate-400">
                        {rowNum}
                      </div>
                      <div className="col-span-4 grid grid-cols-2 gap-2">
                        {right.map((s) => (
                          <SeatButton
                            key={s.id}
                            seat={s}
                            selected={selectedIds.includes(s.id)}
                            onToggle={toggleSeat}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Boarding / Dropping + Live Fare Summary */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
              <h2 className="font-heading font-bold text-lg text-navy flex items-center gap-2">
                <MapPin className="h-5 w-5 text-skybrand" /> Boarding &amp; Dropping Points
              </h2>

              <div>
                <label className="block text-xs font-semibold text-navy/80 mb-1">
                  Boarding Point
                </label>
                <select
                  value={boardingPoint}
                  onChange={(e) => setBoardingPoint(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm font-medium text-navy focus:ring-2 focus:ring-skybrand"
                >
                  {trip.route.boardingPoints.map((bp) => (
                    <option key={bp.name} value={bp.name}>
                      {bp.name} — {bp.address}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy/80 mb-1">
                  Dropping Point
                </label>
                <select
                  value={droppingPoint}
                  onChange={(e) => setDroppingPoint(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-surface text-sm font-medium text-navy focus:ring-2 focus:ring-skybrand"
                >
                  {trip.route.droppingPoints.map((dp) => (
                    <option key={dp.name} value={dp.name}>
                      {dp.name} — {dp.address}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100 space-y-4">
              <h3 className="font-heading font-bold text-lg text-navy">Selected Seats Summary</h3>

              {selectedSeats.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center bg-surface rounded-xl">
                  Click on any available seat in the layout to select.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {selectedSeats.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-skybrand-50 text-navy border border-skybrand/40 px-3 py-1.5 text-xs font-bold"
                      >
                        {s.seatNumber} ({formatINR(s.fare)})
                      </span>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-sm text-slate-600">
                      Base Fare ({selectedSeats.length}{" "}
                      {selectedSeats.length === 1 ? "seat" : "seats"})
                    </span>
                    <span className="font-heading font-extrabold text-2xl text-navy">
                      {formatINR(subtotal)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    * 5% GST &amp; convenience fee calculated on next step
                  </p>
                </div>
              )}

              <button
                type="button"
                disabled={selectedSeats.length === 0 || locking}
                onClick={handleContinue}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-redbrand hover:bg-redbrand-700 text-white font-semibold py-3.5 px-6 shadow-lg shadow-redbrand/25 transition disabled:opacity-50"
              >
                {locking ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Locking Seats...
                  </>
                ) : (
                  <>
                    Continue to Passenger Details <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SeatButton({
  seat,
  selected,
  onToggle,
  isSleeper = false,
}: {
  seat: SeatItem;
  selected: boolean;
  onToggle: (seat: SeatItem) => void;
  isSleeper?: boolean;
}) {
  const unavailable = seat.status === "BOOKED" || seat.status === "LOCKED_OTHER";

  let colorClass =
    "bg-white border-slate-300 text-navy hover:border-skybrand hover:bg-skybrand-50";
  if (unavailable) {
    colorClass = "bg-slate-200 border-slate-200 text-slate-400 cursor-not-allowed";
  } else if (selected) {
    colorClass = "bg-skybrand border-skybrand text-white shadow-md scale-[1.03]";
  } else if (seat.isLadies) {
    colorClass =
      "bg-pink-50 border-pink-400 text-pink-700 hover:bg-pink-100";
  }

  return (
    <button
      type="button"
      disabled={unavailable}
      onClick={() => onToggle(seat)}
      title={`Seat ${seat.seatNumber} — ${formatINR(seat.fare)}${
        seat.isLadies ? " (Ladies Only)" : ""
      }`}
      aria-label={`Seat ${seat.seatNumber}, ${unavailable ? "Booked" : "Available"}, ${formatINR(
        seat.fare
      )}`}
      className={`${
        isSleeper ? "h-14" : "h-11"
      } w-full rounded-xl border-2 text-xs font-bold transition-all flex flex-col items-center justify-center ${colorClass}`}
    >
      <span>{seat.seatNumber}</span>
      <span className={`text-[9px] font-medium ${selected ? "text-white/90" : "opacity-75"}`}>
        ₹{seat.fare}
      </span>
    </button>
  );
}
