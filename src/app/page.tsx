import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let buses: Parameters<typeof HomeClient>[0]["buses"] = [];
  let popularRoutes: Parameters<typeof HomeClient>[0]["popularRoutes"] = [];

  try {
    const { prisma } = await import("@/lib/prisma");
    const [busData, routes] = await Promise.all([
      prisma.bus.findMany({
        where: { active: true },
        orderBy: { busNumber: "asc" },
      }),
      prisma.route.findMany({
        where: { active: true, popular: true },
        include: {
          trips: {
            where: { status: "SCHEDULED" },
            orderBy: { baseFare: "asc" },
            take: 1,
          },
        },
        take: 6,
      }),
    ]);
    buses = busData;
    popularRoutes = routes.map((r) => ({
      id: r.id,
      origin: r.origin,
      destination: r.destination,
      distanceKm: r.distanceKm,
      durationMins: r.durationMins,
      minFare: r.trips[0]?.baseFare ?? 450,
    }));
  } catch {
    // DB not available at build time (Vercel without DATABASE_URL) — render with empty data
  }

  return <HomeClient buses={buses} popularRoutes={popularRoutes} />;
}
