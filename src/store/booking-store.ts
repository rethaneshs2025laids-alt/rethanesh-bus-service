import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SelectedSeatItem {
  seatId: string;
  seatNumber: string;
  seatType: string;
  deck: string;
  isLadies: boolean;
  fare: number;
}

export interface PassengerFormItem {
  seatId: string;
  seatNumber: string;
  name: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  fare: number;
}

interface BookingState {
  sessionId: string;
  tripId: string | null;
  selectedSeats: SelectedSeatItem[];
  boardingPoint: string;
  droppingPoint: string;
  lockExpiresAt: string | null;
  passengers: PassengerFormItem[];
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  phoneOtpVerified: boolean;
  couponCode: string;
  discountAmount: number;
  includeInsurance: boolean;
  gstNumber: string;
  gstCompanyName: string;

  setTrip: (tripId: string) => void;
  setSelection: (payload: {
    tripId: string;
    seats: SelectedSeatItem[];
    boardingPoint: string;
    droppingPoint: string;
    lockExpiresAt: string;
  }) => void;
  setPassengerDetails: (payload: {
    passengers: PassengerFormItem[];
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    phoneOtpVerified: boolean;
    couponCode: string;
    discountAmount: number;
    includeInsurance: boolean;
    gstNumber: string;
    gstCompanyName: string;
  }) => void;
  clearBooking: () => void;
}

function generateClientSessionId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `sess_${Math.random().toString(36).slice(2)}_${Date.now()}`;
}

export const useBookingStore = create<BookingState>()(
  persist(
    (set) => ({
      sessionId: generateClientSessionId(),
      tripId: null,
      selectedSeats: [],
      boardingPoint: "",
      droppingPoint: "",
      lockExpiresAt: null,
      passengers: [],
      contactName: "",
      contactPhone: "",
      contactEmail: "",
      phoneOtpVerified: false,
      couponCode: "",
      discountAmount: 0,
      includeInsurance: false,
      gstNumber: "",
      gstCompanyName: "",

      setTrip: (tripId) =>
        set((state) =>
          state.tripId === tripId
            ? state
            : {
                tripId,
                selectedSeats: [],
                boardingPoint: "",
                droppingPoint: "",
                lockExpiresAt: null,
                passengers: [],
              }
        ),

      setSelection: ({ tripId, seats, boardingPoint, droppingPoint, lockExpiresAt }) =>
        set({
          tripId,
          selectedSeats: seats,
          boardingPoint,
          droppingPoint,
          lockExpiresAt,
        }),

      setPassengerDetails: (payload) => set({ ...payload }),

      clearBooking: () =>
        set({
          tripId: null,
          selectedSeats: [],
          boardingPoint: "",
          droppingPoint: "",
          lockExpiresAt: null,
          passengers: [],
          couponCode: "",
          discountAmount: 0,
          includeInsurance: false,
          gstNumber: "",
          gstCompanyName: "",
        }),
    }),
    {
      name: "rethanesh-booking-state",
    }
  )
);
