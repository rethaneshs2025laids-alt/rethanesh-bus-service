"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Smartphone,
  Building,
  Wallet,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Store,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { BookingStepper } from "@/components/BookingStepper";
import { SeatLockTimer } from "@/components/SeatLockTimer";
import { useBookingStore } from "@/store/booking-store";
import { useToast } from "@/components/ui/toast";
import { calculateFareBreakdown } from "@/lib/pricing";
import { formatINRDecimal } from "@/lib/utils";

type PayMethod = "UPI" | "CARD" | "NETBANKING" | "WALLET";

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

export default function PaymentPage() {
  const router = useRouter();
  const { toast } = useToast();
  const store = useBookingStore();

  const [selectedMethod, setSelectedMethod] = useState<PayMethod>("UPI");
  const [creating, setCreating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Test Simulator Modal State (when placeholder Razorpay keys are active)
  const [simModal, setSimModal] = useState<{
    bookingRef: string;
    orderId: string;
    amountInr: number;
  } | null>(null);

  useEffect(() => {
    if (!store.tripId || store.selectedSeats.length === 0 || store.passengers.length === 0) {
      router.replace("/");
    }
  }, [store.tripId, store.selectedSeats, store.passengers, router]);

  const breakdown = useMemo(
    () =>
      calculateFareBreakdown({
        seatFares: store.selectedSeats.map((s) => s.fare),
        discountAmount: store.discountAmount,
        includeInsurance: store.includeInsurance,
      }),
    [store.selectedSeats, store.discountAmount, store.includeInsurance]
  );

  const loadRazorpayScript = () =>
    new Promise<boolean>((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePayOnline = async () => {
    if (!store.tripId) return;
    setCreating(true);
    setPaymentError(null);

    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: store.tripId,
          sessionId: store.sessionId,
          boardingPoint: store.boardingPoint,
          droppingPoint: store.droppingPoint,
          contactName: store.contactName,
          contactPhone: store.contactPhone,
          contactEmail: store.contactEmail,
          passengers: store.passengers.map((p) => ({
            seatId: p.seatId,
            name: p.name,
            age: p.age,
            gender: p.gender,
          })),
          couponCode: store.couponCode || undefined,
          includeInsurance: store.includeInsurance,
          gstNumber: store.gstNumber || undefined,
          gstCompanyName: store.gstCompanyName || undefined,
          payAtCounter: false,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not create payment order");

      if (json.order?.mode === "RAZORPAY") {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          throw new Error("Could not load Razorpay SDK");
        }
        const rzp = new window.Razorpay({
          key: json.order.keyId,
          amount: json.order.amount,
          currency: json.order.currency,
          name: "Rethanesh Bus Service",
          description: `Bus Ticket ${json.bookingRef}`,
          order_id: json.order.orderId,
          prefill: {
            name: store.contactName,
            email: store.contactEmail,
            contact: store.contactPhone,
          },
          theme: { color: "#0B1F4B" },
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            await verifyServerPayment({
              bookingRef: json.bookingRef,
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              outcome: "SUCCESS",
            });
          },
        });
        rzp.open();
      } else {
        // Built-in Razorpay Test-Mode Simulator Modal
        setSimModal({
          bookingRef: json.bookingRef,
          orderId: json.order.orderId,
          amountInr: json.breakdown.totalAmount,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment initiation failed";
      setPaymentError(msg);
      toast({ title: "Payment error", description: msg, type: "error" });
    } finally {
      setCreating(false);
    }
  };

  const verifyServerPayment = async (opts: {
    bookingRef: string;
    orderId: string;
    paymentId?: string;
    signature?: string;
    outcome: "SUCCESS" | "FAILED";
  }) => {
    setVerifying(true);
    setPaymentError(null);
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingRef: opts.bookingRef,
          razorpayOrderId: opts.orderId,
          razorpayPaymentId: opts.paymentId,
          razorpaySignature: opts.signature,
          method: selectedMethod,
          simulateOutcome: opts.outcome,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Payment failed");

      setSimModal(null);
      store.clearBooking();
      toast({
        title: "Booking Confirmed!",
        description: `Booking ID ${json.bookingRef} confirmed.`,
        type: "success",
      });
      router.push(`/booking/confirmation/${json.bookingRef}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment verification failed";
      setPaymentError(msg);
      setSimModal(null);
      toast({ title: "Payment unsuccessful", description: msg, type: "error" });
    } finally {
      setVerifying(false);
    }
  };

  const handlePayAtCounter = async () => {
    if (!store.tripId) return;
    setCreating(true);
    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: store.tripId,
          sessionId: store.sessionId,
          boardingPoint: store.boardingPoint,
          droppingPoint: store.droppingPoint,
          contactName: store.contactName,
          contactPhone: store.contactPhone,
          contactEmail: store.contactEmail,
          passengers: store.passengers.map((p) => ({
            seatId: p.seatId,
            name: p.name,
            age: p.age,
            gender: p.gender,
          })),
          couponCode: store.couponCode || undefined,
          includeInsurance: store.includeInsurance,
          gstNumber: store.gstNumber || undefined,
          gstCompanyName: store.gstCompanyName || undefined,
          payAtCounter: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Booking failed");

      store.clearBooking();
      toast({
        title: "Seat reserved (Pay at Counter)",
        description: `Booking ID ${json.bookingRef} confirmed!`,
        type: "success",
      });
      router.push(`/booking/confirmation/${json.bookingRef}`);
    } catch (err) {
      toast({
        title: "Could not complete booking",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface pb-16">
      <BookingStepper current="payment" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-heading text-2xl font-bold text-navy">Secure Payment</h1>
            <p className="text-sm text-slate-500">
              256-bit SSL encrypted • Powered by Razorpay (Test Mode)
            </p>
          </div>
          <SeatLockTimer />
        </div>

        {paymentError && (
          <div className="mb-6 rounded-2xl bg-redbrand-50 border border-redbrand/40 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-redbrand text-sm font-medium">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{paymentError}</span>
            </div>
            <button
              type="button"
              onClick={handlePayOnline}
              className="px-4 py-2 rounded-xl bg-redbrand text-white text-xs font-semibold shrink-0"
            >
              Retry Payment
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Payment Methods */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl p-6 shadow-soft border border-slate-100 space-y-4">
              <h2 className="font-heading font-bold text-lg text-navy">
                Choose Razorpay Payment Mode
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: "UPI" as PayMethod,
                    label: "UPI (GPay, PhonePe, Paytm)",
                    sub: "Instant zero-fee UPI",
                    icon: Smartphone,
                  },
                  {
                    id: "CARD" as PayMethod,
                    label: "Credit / Debit Card",
                    sub: "Visa, Mastercard, RuPay",
                    icon: CreditCard,
                  },
                  {
                    id: "NETBANKING" as PayMethod,
                    label: "Net Banking",
                    sub: "SBI, HDFC, ICICI, Axis & more",
                    icon: Building,
                  },
                  {
                    id: "WALLET" as PayMethod,
                    label: "Wallets",
                    sub: "Amazon Pay, PhonePe, Freecharge",
                    icon: Wallet,
                  },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = selectedMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethod(m.id)}
                      className={`text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-3 ${
                        active
                          ? "border-skybrand bg-skybrand-50/70 shadow-sm"
                          : "border-slate-200 hover:border-skybrand/40"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 mt-0.5 shrink-0 ${
                          active ? "text-skybrand" : "text-slate-500"
                        }`}
                      />
                      <div>
                        <p className="font-semibold text-sm text-navy">{m.label}</p>
                        <p className="text-xs text-slate-500">{m.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={creating || verifying}
                onClick={handlePayOnline}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-redbrand hover:bg-redbrand-700 text-white font-semibold py-4 px-6 shadow-lg shadow-redbrand/25 transition disabled:opacity-50"
              >
                {creating ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Initializing Secure Checkout...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" /> Pay {formatINRDecimal(breakdown.totalAmount)} via{" "}
                    {selectedMethod}
                  </>
                )}
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200" />
                <span className="flex-shrink mx-3 text-xs text-slate-400 uppercase font-semibold">
                  OR
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <button
                type="button"
                disabled={creating || verifying}
                onClick={handlePayAtCounter}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 border-navy text-navy hover:bg-navy hover:text-white font-semibold py-3 px-6 transition"
              >
                <Store className="h-4 w-4" />
                <span>Reserve Now &amp; Pay Cash at Boarding Counter</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-slate-500 px-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                We never store your card or UPI PIN. Signatures are verified server-side via HMAC
                SHA-256.
              </span>
            </div>
          </div>

          {/* RIGHT: Fare Breakup */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100 space-y-4">
              <h3 className="font-heading font-bold text-lg text-navy">Order Summary</h3>
              <div className="text-xs text-slate-600 space-y-1 bg-surface p-3.5 rounded-xl">
                <p>
                  <strong>Seats:</strong>{" "}
                  {store.selectedSeats.map((s) => s.seatNumber).join(", ")}
                </p>
                <p>
                  <strong>Contact:</strong> {store.contactName} ({store.contactPhone})
                </p>
                <p>
                  <strong>Boarding:</strong> {store.boardingPoint}
                </p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Base Fare</span>
                  <span>{formatINRDecimal(breakdown.baseFare)}</span>
                </div>
                {breakdown.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Coupon Discount</span>
                    <span>- {formatINRDecimal(breakdown.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>CGST (2.5%) + SGST (2.5%)</span>
                  <span>{formatINRDecimal(breakdown.gstAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Convenience Fee</span>
                  <span>{formatINRDecimal(breakdown.convenienceFee)}</span>
                </div>
                {breakdown.insuranceFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Travel Insurance</span>
                    <span>{formatINRDecimal(breakdown.insuranceFee)}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                  <span className="font-heading font-bold text-navy">Total Amount</span>
                  <span className="font-heading font-extrabold text-2xl text-redbrand">
                    {formatINRDecimal(breakdown.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Razorpay Test-Mode Simulator Modal */}
      {simModal && (
        <div className="fixed inset-0 z-50 bg-navy/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-card border border-slate-200">
            <div className="bg-navy text-white p-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-skybrand font-bold">
                  Razorpay Test Mode Checkout
                </p>
                <h3 className="font-heading font-bold text-lg">RETHANESH BUS SERVICE</h3>
                <p className="text-xs text-slate-300">Order: {simModal.orderId}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-300">Payable</p>
                <p className="font-heading font-bold text-xl">
                  {formatINRDecimal(simModal.amountInr)}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-xl bg-surface p-3.5 text-xs text-navy space-y-1">
                <p>
                  <strong>Method:</strong> {selectedMethod}
                </p>
                <p>
                  <strong>Booking Ref:</strong> {simModal.bookingRef}
                </p>
                <p className="text-slate-500">
                  Server verifies HMAC SHA-256 signature upon confirmation.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() =>
                    verifyServerPayment({
                      bookingRef: simModal.bookingRef,
                      orderId: simModal.orderId,
                      outcome: "SUCCESS",
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 transition"
                >
                  {verifying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Authorize &amp; Complete Test Payment</span>
                </button>

                <button
                  type="button"
                  disabled={verifying}
                  onClick={() =>
                    verifyServerPayment({
                      bookingRef: simModal.bookingRef,
                      orderId: simModal.orderId,
                      outcome: "FAILED",
                    })
                  }
                  className="w-full rounded-xl border border-redbrand/40 text-redbrand hover:bg-redbrand-50 font-semibold py-2.5 text-xs transition"
                >
                  Simulate Payment Failure (Test Retry Flow)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
