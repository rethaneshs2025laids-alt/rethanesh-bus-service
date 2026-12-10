"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Timer } from "lucide-react";
import { useBookingStore } from "@/store/booking-store";
import { useToast } from "./ui/toast";

export function SeatLockTimer() {
  const router = useRouter();
  const { toast } = useToast();
  const { lockExpiresAt, tripId, sessionId, clearBooking } = useBookingStore();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!lockExpiresAt) return;

    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(lockExpiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);

      if (diff === 0) {
        if (tripId) {
          fetch(`/api/seats/lock?tripId=${encodeURIComponent(tripId)}&sessionId=${encodeURIComponent(sessionId)}`, {
            method: "DELETE",
          }).catch(() => {});
        }
        clearBooking();
        toast({
          title: "Seat lock expired",
          description: "Your 10-minute checkout hold timed out. Please re-select seats.",
          type: "error",
        });
        router.push(tripId ? `/booking/seats/${tripId}` : "/");
      }
    };

    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [lockExpiresAt, tripId, sessionId, clearBooking, router, toast]);

  if (secondsLeft === null) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const urgent = secondsLeft < 120;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold border ${
        urgent
          ? "bg-redbrand-50 text-redbrand border-redbrand/40 animate-pulse"
          : "bg-skybrand-50 text-navy border-skybrand/40"
      }`}
    >
      <Timer className="h-4 w-4 text-redbrand" />
      <span>
        Seat Hold: {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
      </span>
    </div>
  );
}
