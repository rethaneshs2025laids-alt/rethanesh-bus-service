import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are a helpful customer support assistant for Rethanesh Bus Service, a premium bus company based in Coimbatore, Tamil Nadu, India.

Company Info:
- Name: RETHANESH BUS SERVICE
- Tagline: "Travel with Comfort. Reach with Confidence."
- Phone: +91 98422 77889
- Email: bookings@rethaneshbus.com
- Address: 42, Omni Bus Stand Road, Gandhipuram, Coimbatore, Tamil Nadu - 641012

Routes: Coimbatore ↔ Chennai (505km, ~8h30m, from ₹620), Coimbatore ↔ Bangalore (365km, ~6h45m, from ₹540), Coimbatore ↔ Madurai (215km, ~4h30m, from ₹390), Coimbatore ↔ Salem (165km, ~3h30m, from ₹290)

Bus types: AC Sleeper (2+1), AC Seater (2x2), Non-AC Seater
Amenities: AC, Wi-Fi, USB charging, CCTV, Live GPS, Reading light, Mineral water, Blanket

Policies:
- Cancellation: >24h = 75% refund, 12-24h = 50% refund, <12h = no refund
- Seat lock: 10 minutes during checkout
- Max seats per booking: 6
- ID required: Aadhaar, Driving License, Passport, or Voter ID

Coupons: RETHANESH10 (10% off up to ₹200), FIRSTTRIP (₹150 off on ₹800+), FAMILY200 (₹200 off on ₹1500+)
Payment: Razorpay (UPI, Cards, Net Banking, Wallets) or Pay at Counter

Be concise, friendly, and helpful. Answer only Rethanesh Bus Service related questions.`;

function ruleBasedReply(text: string): string {
  const t = text.toLowerCase();
  if (t.includes("hi") || t.includes("hello") || t.includes("hey"))
    return "Hello! 👋 Welcome to Rethanesh Bus Service.\n\nI can help you with:\n• Routes & fares\n• Booking assistance\n• Cancellation & refunds\n• Coupons & offers\n• Charter enquiries\n\nWhat can I help you with?";
  if (t.includes("cancel") || t.includes("refund"))
    return "Cancellation policy:\n• >24h before departure → 75% refund\n• 12–24h before → 50% refund\n• <12h before → Non-refundable\n\nRefunds are processed automatically to your original payment source.";
  if (t.includes("coupon") || t.includes("discount") || t.includes("offer"))
    return "Active coupons:\n• RETHANESH10 — 10% off up to ₹200\n• FIRSTTRIP — ₹150 off on ₹800+\n• FAMILY200 — ₹200 off on ₹1500+\n\nEnter the code at checkout!";
  if (t.includes("charter") || t.includes("wedding") || t.includes("group"))
    return "Yes! We offer full bus charters for weddings, pilgrimages & group tours.\n\n📞 +91 98422 77889\n📧 bookings@rethaneshbus.com\n\nOr use the Charter Enquiry form on our homepage.";
  if (t.includes("payment") || t.includes("pay") || t.includes("upi"))
    return "We accept UPI, Credit/Debit Cards, Net Banking & Wallets via Razorpay, plus Pay at Counter. All payments are 100% secure.";
  if (t.includes("seat") || t.includes("sleeper") || t.includes("seater"))
    return "We offer:\n• AC Sleeper (2+1) — overnight comfort\n• AC Seater (2x2) — day trips\n• Non-AC Seater (2x2) — budget option\n\nAll buses have CCTV, GPS, USB charging & Wi-Fi.";
  if (t.includes("id") || t.includes("proof") || t.includes("document"))
    return "Carry any original ID while boarding:\n• Aadhaar Card\n• Driving License\n• Passport\n• Voter ID\n\nAlong with your E-Ticket QR code.";
  if (t.includes("route") || t.includes("chennai") || t.includes("bangalore") || t.includes("madurai") || t.includes("salem"))
    return "Our routes:\n• Coimbatore ↔ Chennai — from ₹620 (~8h 30m)\n• Coimbatore ↔ Bangalore — from ₹540 (~6h 45m)\n• Coimbatore ↔ Madurai — from ₹390 (~4h 30m)\n• Coimbatore ↔ Salem — from ₹290 (~3h 30m)";
  return "I'm here to help! Ask me about routes, fares, booking, cancellations, or coupons. You can also call us at +91 98422 77889.";
}

export async function POST(req: NextRequest) {
  const { messages } = await req.json();
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    const last = messages[messages.length - 1]?.content ?? "";
    return NextResponse.json({ reply: ruleBasedReply(last) });
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "gpt-3.5-turbo",
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      max_tokens: 300,
      temperature: 0.7,
    }),
  });

  const data = await res.json();
  const reply = data.choices?.[0]?.message?.content ?? "Sorry, I couldn't process that. Please call +91 98422 77889.";
  return NextResponse.json({ reply });
}
