export interface FareBreakdownInput {
  seatFares: number[];
  discountAmount?: number;
  includeInsurance?: boolean;
}

export interface FareBreakdown {
  baseFare: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  convenienceFee: number;
  insuranceFee: number;
  discountAmount: number;
  totalAmount: number;
}

/**
 * Computes transparent GST (5% for AC/passenger transport), convenience fee,
 * optional travel insurance (₹15/passenger), and coupon discounts.
 */
export function calculateFareBreakdown(input: FareBreakdownInput): FareBreakdown {
  const baseFare = Math.round(input.seatFares.reduce((sum, f) => sum + f, 0) * 100) / 100;
  const seatCount = input.seatFares.length;
  const discountAmount = Math.min(Math.max(0, input.discountAmount ?? 0), baseFare);
  const taxableAfterDiscount = Math.max(0, baseFare - discountAmount);
  const gstAmount = Math.round(taxableAfterDiscount * 0.05 * 100) / 100; // 5% GST (2.5% CGST + 2.5% SGST)
  const cgstAmount = Math.round((gstAmount / 2) * 100) / 100;
  const sgstAmount = Math.round((gstAmount - cgstAmount) * 100) / 100;
  const convenienceFee = seatCount > 0 ? Math.round(seatCount * 25 * 100) / 100 : 0;
  const insuranceFee = input.includeInsurance && seatCount > 0 ? seatCount * 15 : 0;
  const totalAmount =
    Math.round((taxableAfterDiscount + gstAmount + convenienceFee + insuranceFee) * 100) / 100;

  return {
    baseFare,
    gstAmount,
    cgstAmount,
    sgstAmount,
    convenienceFee,
    insuranceFee,
    discountAmount,
    totalAmount,
  };
}

export function computeCouponDiscount(
  baseFare: number,
  discountType: string,
  discountValue: number,
  maxDiscount?: number | null,
  minOrderAmount = 0
): { valid: boolean; discount: number; message?: string } {
  if (baseFare < minOrderAmount) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum base fare of ₹${minOrderAmount} required for this coupon.`,
    };
  }

  let discount = 0;
  if (discountType === "PERCENT") {
    discount = Math.round(((baseFare * discountValue) / 100) * 100) / 100;
    if (maxDiscount && discount > maxDiscount) {
      discount = maxDiscount;
    }
  } else {
    discount = discountValue;
  }

  discount = Math.min(discount, baseFare);
  return { valid: true, discount };
}

export function computeRefundAmount(
  totalAmount: number,
  travelDateStr: string,
  departureTimeStr: string,
  now = new Date()
): { refundAmount: number; policyTier: string; percentage: number } {
  const [hours, mins] = departureTimeStr.split(":").map(Number);
  const departureDate = new Date(`${travelDateStr}T00:00:00`);
  departureDate.setHours(hours || 0, mins || 0, 0, 0);

  const diffHours = (departureDate.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (diffHours >= 24) {
    return {
      refundAmount: Math.round(totalAmount * 0.75 * 100) / 100,
      policyTier: "75% Refund (>24 hrs before departure)",
      percentage: 75,
    };
  }
  if (diffHours >= 12) {
    return {
      refundAmount: Math.round(totalAmount * 0.5 * 100) / 100,
      policyTier: "50% Refund (12-24 hrs before departure)",
      percentage: 50,
    };
  }
  return {
    refundAmount: 0,
    policyTier: "No Refund (<12 hrs before departure)",
    percentage: 0,
  };
}
