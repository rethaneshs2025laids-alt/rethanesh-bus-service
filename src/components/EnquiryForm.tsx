"use client";

import React, { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
import { useToast } from "./ui/toast";

export function EnquiryForm({ defaultService = "CHARTER" }: { defaultService?: string }) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [serviceType, setServiceType] = useState(defaultService);
  const [travelDate, setTravelDate] = useState("");
  const [routeInfo, setRouteInfo] = useState("");
  const [passengers, setPassengers] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          serviceType,
          travelDate: travelDate || undefined,
          routeInfo: routeInfo || undefined,
          passengers: passengers ? Number(passengers) : undefined,
          message,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Submission failed");

      setSubmitted(true);
      toast({
        title: "Enquiry received!",
        description: "Our fleet coordinator will reach out within 30 minutes.",
        type: "success",
      });
    } catch (err) {
      toast({
        title: "Could not submit enquiry",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-8 text-center space-y-3">
        <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
        <h3 className="font-heading font-bold text-xl text-navy">Thank You for Reaching Out!</h3>
        <p className="text-sm text-slate-600">
          Your {serviceType.toLowerCase()} enquiry has been logged. Our Gandhipuram dispatch team
          will contact you shortly.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setMessage("");
          }}
          className="text-sm font-semibold text-skybrand hover:underline"
        >
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-navy/80 mb-1">Full Name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-navy/80 mb-1">Mobile Number *</label>
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-navy/80 mb-1">Service Type</label>
          <select
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
          >
            <option value="CHARTER">Bus Charter / Rental</option>
            <option value="WEDDING">Wedding &amp; Events</option>
            <option value="CORPORATE">Corporate / Industrial Visit</option>
            <option value="GENERAL">General Travel Enquiry</option>
            <option value="SUPPORT">Booking Support</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-navy/80 mb-1">Email (Optional)</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-navy/80 mb-1">Travel Date</label>
          <input
            type="date"
            value={travelDate}
            onChange={(e) => setTravelDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-navy/80 mb-1">Route / Destination</label>
          <input
            value={routeInfo}
            onChange={(e) => setRouteInfo(e.target.value)}
            placeholder="e.g. Coimbatore - Ooty"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-navy/80 mb-1">Group Size</label>
          <input
            type="number"
            min={1}
            value={passengers}
            onChange={(e) => setPassengers(e.target.value)}
            placeholder="e.g. 40"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-navy/80 mb-1">Message / Requirements *</label>
        <textarea
          required
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your trip requirements, pickup point, or support query..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-skybrand focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-redbrand hover:bg-redbrand-700 text-white font-semibold px-6 py-3 shadow-md transition disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        <span>{loading ? "Sending..." : "Submit Enquiry"}</span>
      </button>
    </form>
  );
}
