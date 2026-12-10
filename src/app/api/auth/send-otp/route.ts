import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendOtpNotification } from "@/lib/notifications";

const schema = z.object({
  identifier: z.string().min(5).max(120),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const limit = checkRateLimit(`otp:${ip}`, 10, 60_000);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many OTP requests. Wait a minute." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email or phone is required" }, { status: 400 });
    }

    const identifier = parsed.data.identifier.trim();
    const isEmail = identifier.includes("@");
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.user.upsert({
      where: isEmail ? { email: identifier.toLowerCase() } : { phone: identifier },
      update: { otpCode, otpExpiresAt },
      create: {
        email: isEmail ? identifier.toLowerCase() : null,
        phone: isEmail ? null : identifier,
        otpCode,
        otpExpiresAt,
      },
    });

    await sendOtpNotification(identifier, otpCode);

    return NextResponse.json({
      ok: true,
      message: "OTP sent successfully",
      // Exposed only in non-production for easy local testing (also 123456 works as dev fallback)
      devOtp: process.env.NODE_ENV !== "production" ? otpCode : undefined,
    });
  } catch (err) {
    console.error("Send OTP error:", err);
    return NextResponse.json({ error: "Failed to send OTP" }, { status: 500 });
  }
}
