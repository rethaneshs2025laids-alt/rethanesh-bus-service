import crypto from "crypto";
import Razorpay from "razorpay";

export function isLiveRazorpayConfigured(): boolean {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const secret = process.env.RAZORPAY_KEY_SECRET || "";
  return (
    Boolean(keyId && secret) &&
    !keyId.includes("placeholder") &&
    !secret.includes("placeholder")
  );
}

function getRazorpayClient(): Razorpay | null {
  if (!isLiveRazorpayConfigured()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  });
}

export async function createPaymentOrder(params: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}) {
  const amountPaise = Math.round(params.amountInr * 100);
  const client = getRazorpayClient();

  if (client) {
    const order = await client.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes,
    });
    return {
      mode: "RAZORPAY" as const,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID!,
    };
  }

  // Test-mode simulated Razorpay order when placeholder env keys are used
  const simOrderId = `order_test_${crypto.randomBytes(8).toString("hex")}`;
  return {
    mode: "TEST_SIMULATOR" as const,
    orderId: simOrderId,
    amount: amountPaise,
    currency: "INR",
    keyId: "rzp_test_placeholder",
  };
}

export function createTestPaymentSignature(orderId: string, paymentId: string): string {
  const secret = process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_placeholder";
  return crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

export function verifyPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_placeholder";
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signature, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const webhookSecret =
    process.env.RAZORPAY_WEBHOOK_SECRET || "rzp_webhook_secret_placeholder";
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function processRazorpayRefund(
  paymentId: string,
  amountInr: number
): Promise<{ refundId: string; status: string }> {
  const client = getRazorpayClient();
  if (client && !paymentId.startsWith("pay_test_") && !paymentId.startsWith("pay_seed_")) {
    const refund = await client.payments.refund(paymentId, {
      amount: Math.round(amountInr * 100),
    });
    return {
      refundId: refund.id,
      status: refund.status || "processed",
    };
  }
  return {
    refundId: `rfnd_test_${crypto.randomBytes(6).toString("hex")}`,
    status: "PROCESSED",
  };
}
