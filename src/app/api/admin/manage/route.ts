import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

function isAdminRole(role?: string) {
  return role === "SUPER_ADMIN" || role === "STAFF" || role === "COUNTER_AGENT";
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { role?: string } | undefined;
  if (!isAdminRole(user?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { action } = body;

    if (action === "CREATE_TRIP") {
      const trip = await prisma.trip.create({
        data: {
          busId: body.busId,
          routeId: body.routeId,
          travelDate: body.travelDate,
          departureTime: body.departureTime,
          arrivalTime: body.arrivalTime,
          arrivalNextDay: Boolean(body.arrivalNextDay),
          baseFare: Number(body.baseFare),
          status: "SCHEDULED",
        },
      });
      return NextResponse.json({ ok: true, trip });
    }

    if (action === "UPDATE_TRIP_FARE") {
      const trip = await prisma.trip.update({
        where: { id: body.tripId },
        data: { baseFare: Number(body.baseFare) },
      });
      return NextResponse.json({ ok: true, trip });
    }

    if (action === "CREATE_COUPON") {
      const coupon = await prisma.coupon.create({
        data: {
          code: String(body.code).trim().toUpperCase(),
          description: String(body.description || "Special Offer"),
          discountType: body.discountType === "PERCENT" ? "PERCENT" : "FLAT",
          discountValue: Number(body.discountValue),
          maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : null,
          minOrderAmount: Number(body.minOrderAmount || 0),
          active: true,
        },
      });
      return NextResponse.json({ ok: true, coupon });
    }

    if (action === "TOGGLE_COUPON") {
      const coupon = await prisma.coupon.update({
        where: { id: body.couponId },
        data: { active: Boolean(body.active) },
      });
      return NextResponse.json({ ok: true, coupon });
    }

    if (action === "UPDATE_ENQUIRY") {
      const enquiry = await prisma.enquiry.update({
        where: { id: body.enquiryId },
        data: {
          status: body.status,
          adminNotes: body.adminNotes || undefined,
        },
      });
      return NextResponse.json({ ok: true, enquiry });
    }

    if (action === "CREATE_ROUTE") {
      const route = await prisma.route.create({
        data: {
          origin: body.origin,
          destination: body.destination,
          distanceKm: Number(body.distanceKm || 200),
          durationMins: Number(body.durationMins || 240),
          boardingPoints: JSON.stringify([
            { name: `${body.origin} Central Bus Stand`, timeOffsetMins: 0, address: body.origin, mapUrl: "" },
          ]),
          droppingPoints: JSON.stringify([
            { name: `${body.destination} Central Bus Stand`, timeOffsetMins: 0, address: body.destination, mapUrl: "" },
          ]),
          popular: Boolean(body.popular),
        },
      });
      return NextResponse.json({ ok: true, route });
    }

    return NextResponse.json({ error: "Unknown admin action" }, { status: 400 });
  } catch (err) {
    console.error("Admin manage error:", err);
    return NextResponse.json({ error: "Admin operation failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { role?: string } | undefined;
  if (!isAdminRole(user?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const exportType = req.nextUrl.searchParams.get("export");
  if (exportType === "bookings-csv") {
    const bookings = await prisma.booking.findMany({
      include: { trip: { include: { route: true, bus: true } }, payment: true, invoice: true },
      orderBy: { createdAt: "desc" },
    });

    const header = [
      "BookingRef",
      "PNR",
      "Status",
      "Route",
      "TravelDate",
      "ContactName",
      "Phone",
      "BaseFare",
      "GST",
      "TotalAmount",
      "PaymentMode",
      "PaymentStatus",
      "InvoiceNumber",
    ].join(",");

    const rows = bookings.map((b) =>
      [
        b.bookingRef,
        b.pnr,
        b.status,
        `"${b.trip.route.origin} -> ${b.trip.route.destination}"`,
        b.trip.travelDate,
        `"${b.contactName}"`,
        b.contactPhone,
        b.baseFare,
        b.gstAmount,
        b.totalAmount,
        b.payment?.method || "",
        b.payment?.status || "",
        b.invoice?.invoiceNumber || "",
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="rethanesh-bookings-gst-report.csv"`,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
