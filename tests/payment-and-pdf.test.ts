import { describe, it, expect } from "vitest";
import {
  createTestPaymentSignature,
  verifyPaymentSignature,
} from "../src/lib/razorpay";
import { generateInvoicePdf, generateTicketPdf, PdfBookingData } from "../src/lib/pdf";

describe("Razorpay Signature & PDF Generation", () => {
  it("verifies valid HMAC SHA-256 Razorpay payment signature and rejects tampered ones", () => {
    const orderId = "order_test_abc123";
    const paymentId = "pay_test_xyz789";
    const sig = createTestPaymentSignature(orderId, paymentId);

    expect(verifyPaymentSignature({ orderId, paymentId, signature: sig })).toBe(true);
    expect(
      verifyPaymentSignature({ orderId, paymentId, signature: sig.replace(/.$/, "0") })
    ).toBe(false);
  });

  it("generates valid PDF buffers for E-Ticket (with QR) and Tax Invoice", async () => {
    const sampleBooking: PdfBookingData = {
      bookingRef: "RBS-2026-000999",
      pnr: "PNR999888",
      status: "CONFIRMED",
      contactName: "Karthik Sundaram",
      contactPhone: "9842211223",
      contactEmail: "karthik@example.com",
      boardingPoint: "Gandhipuram Omni Bus Stand",
      droppingPoint: "Koyambedu CMBT",
      baseFare: 1150,
      gstAmount: 57.5,
      convenienceFee: 25,
      insuranceFee: 15,
      discountAmount: 0,
      totalAmount: 1247.5,
      couponCode: null,
      gstNumber: "33AABCR4829L1Z5",
      gstCompanyName: "Sundaram Tech Pvt Ltd",
      createdAt: new Date(),
      trip: {
        travelDate: "2026-12-05",
        departureTime: "21:30",
        arrivalTime: "06:00",
        bus: {
          name: "Rethanesh Garuda AC Sleeper",
          busNumber: "TN-38-RB-1001",
          busType: "AC_SLEEPER",
        },
        route: {
          origin: "Coimbatore",
          destination: "Chennai",
        },
      },
      passengers: [
        {
          seatNumber: "L1",
          name: "Karthik Sundaram",
          age: 31,
          gender: "MALE",
          fare: 1150,
        },
      ],
      payment: {
        razorpayPaymentId: "pay_test_999",
        method: "UPI",
        status: "PAID",
        paidAt: new Date(),
      },
      invoice: {
        invoiceNumber: "INV-RBS-2026-000999",
        issuedAt: new Date(),
        taxableAmount: 1150,
        cgstAmount: 28.75,
        sgstAmount: 28.75,
        totalAmount: 1247.5,
        companyGstin: "33AABCR4829L1Z5",
      },
    };

    const ticketBytes = await generateTicketPdf(sampleBooking);
    const invoiceBytes = await generateInvoicePdf(sampleBooking);

    expect(ticketBytes.length).toBeGreaterThan(5000);
    expect(invoiceBytes.length).toBeGreaterThan(5000);
    // PDF magic header "%PDF-"
    expect(Buffer.from(ticketBytes.slice(0, 5)).toString("utf8")).toBe("%PDF-");
    expect(Buffer.from(invoiceBytes.slice(0, 5)).toString("utf8")).toBe("%PDF-");
  });
});
