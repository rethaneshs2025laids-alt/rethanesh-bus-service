import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { getTodayISO } from "@/lib/utils";

function isAdminRole(role?: string) {
  return role === "SUPER_ADMIN" || role === "STAFF" || role === "COUNTER_AGENT";
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const user = session?.user as { role?: string } | undefined;
  if (!isAdminRole(user?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const today = getTodayISO();

  const [bookings, tripsToday, buses, routes, coupons, enquiries, refunds] = await Promise.all([
    prisma.booking.findMany({
      include: {
        trip: { include: { route: true, bus: true } },
        passengers: true,
        payment: true,
        invoice: true,
        refund: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.trip.findMany({
      where: { travelDate: today },
      include: {
        bus: true,
        route: true,
        bookings: {
          where: { status: { in: ["CONFIRMED", "PENDING"] } },
          include: { passengers: true },
        },
      },
    }),
    prisma.bus.findMany({ orderBy: { busNumber: "asc" } }),
    prisma.route.findMany({ orderBy: { origin: "asc" } }),
    prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.refund.findMany({ orderBy: { processedAt: "desc" } }),
  ]);

  const confirmedBookings = bookings.filter((b) => b.status === "CONFIRMED");
  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalGstCollected = confirmedBookings.reduce((sum, b) => sum + b.gstAmount, 0);

  const bookingsToday = bookings.filter(
    (b) => b.createdAt.toISOString().startsWith(today) && b.status !== "CANCELLED"
  ).length;

  let totalCapacityToday = 0;
  let totalOccupiedToday = 0;
  for (const t of tripsToday) {
    totalCapacityToday += t.bus.totalSeats;
    totalOccupiedToday += t.bookings.reduce((s, b) => s + b.passengers.length, 0);
  }
  const occupancyPercent =
    totalCapacityToday > 0 ? Math.round((totalOccupiedToday / totalCapacityToday) * 100) : 0;

  // Top routes aggregation
  const routeStatsMap = new Map<string, { route: string; bookings: number; revenue: number }>();
  for (const b of confirmedBookings) {
    const key = `${b.trip.route.origin} → ${b.trip.route.destination}`;
    const existing = routeStatsMap.get(key) || { route: key, bookings: 0, revenue: 0 };
    existing.bookings += 1;
    existing.revenue += b.totalAmount;
    routeStatsMap.set(key, existing);
  }
  const topRoutes = Array.from(routeStatsMap.values()).sort((a, b) => b.revenue - a.revenue);

  // Daily revenue series (last 7 days or by travelDate)
  const dailyMap = new Map<string, { date: string; revenue: number; bookings: number }>();
  for (const b of confirmedBookings) {
    const d = b.trip.travelDate;
    const entry = dailyMap.get(d) || { date: d, revenue: 0, bookings: 0 };
    entry.revenue += b.totalAmount;
    entry.bookings += 1;
    dailyMap.set(d, entry);
  }
  const revenueSeries = Array.from(dailyMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  return NextResponse.json({
    kpis: {
      totalRevenue,
      totalGstCollected,
      bookingsToday,
      totalBookings: bookings.length,
      occupancyPercent,
      pendingEnquiries: enquiries.filter((e) => e.status === "NEW").length,
      totalRefunded: refunds.reduce((s, r) => s + r.amount, 0),
    },
    topRoutes,
    revenueSeries,
    bookings,
    tripsToday,
    buses,
    routes,
    coupons,
    enquiries,
  });
}
