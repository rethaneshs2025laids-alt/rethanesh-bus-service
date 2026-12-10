import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [buses, routes] = await Promise.all([
      prisma.bus.findMany({ where: { active: true }, orderBy: { busNumber: "asc" } }),
      prisma.route.findMany({ where: { active: true, popular: true } }),
    ]);
    return NextResponse.json({ buses, routes });
  } catch (err) {
    console.error("Fleet fetch error:", err);
    return NextResponse.json({ error: "Failed to load fleet" }, { status: 500 });
  }
}
