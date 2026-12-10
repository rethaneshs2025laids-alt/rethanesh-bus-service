import { describe, it, expect } from "vitest";
import {
  calculateFareBreakdown,
  computeCouponDiscount,
  computeRefundAmount,
} from "../src/lib/pricing";

describe("Fare Breakdown & Coupon Pricing", () => {
  it("calculates base fare, 5% GST (CGST + SGST), convenience fee, and total accurately", () => {
    const res = calculateFareBreakdown({
      seatFares: [1000, 1000],
      discountAmount: 200,
      includeInsurance: true,
    });

    expect(res.baseFare).toBe(2000);
    expect(res.discountAmount).toBe(200);
    // Taxable = 1800 -> 5% GST = 90 (45 CGST + 45 SGST)
    expect(res.gstAmount).toBe(90);
    expect(res.cgstAmount).toBe(45);
    expect(res.sgstAmount).toBe(45);
    // 2 seats * 25 convenience = 50; 2 seats * 15 insurance = 30
    expect(res.convenienceFee).toBe(50);
    expect(res.insuranceFee).toBe(30);
    expect(res.totalAmount).toBe(1970);
  });

  it("caps percentage coupon discount at maxDiscount", () => {
    const res = computeCouponDiscount(3000, "PERCENT", 10, 200, 400);
    expect(res.valid).toBe(true);
    expect(res.discount).toBe(200);
  });

  it("rejects coupon below minOrderAmount", () => {
    const res = computeCouponDiscount(350, "FLAT", 150, 150, 800);
    expect(res.valid).toBe(false);
    expect(res.discount).toBe(0);
  });

  it("computes 75%, 50%, and 0% refund tiers based on departure window", () => {
    const now = new Date("2026-12-01T10:00:00");
    const tier75 = computeRefundAmount(1000, "2026-12-03", "21:00", now);
    expect(tier75.percentage).toBe(75);
    expect(tier75.refundAmount).toBe(750);

    const tier50 = computeRefundAmount(1000, "2026-12-02", "04:00", now);
    expect(tier50.percentage).toBe(50);
    expect(tier50.refundAmount).toBe(500);

    const tier0 = computeRefundAmount(1000, "2026-12-01", "16:00", now);
    expect(tier0.percentage).toBe(0);
    expect(tier0.refundAmount).toBe(0);
  });
});
