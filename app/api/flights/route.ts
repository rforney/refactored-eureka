import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const flightNumber = searchParams.get("flightNumber")?.toUpperCase().trim();
  const dateStr = searchParams.get("date");

  if (!flightNumber) {
    return NextResponse.json({ error: "flightNumber is required." }, { status: 400 });
  }

  // Build date filter: if date provided, match that calendar day; otherwise return all
  let dateFilter: { gte?: Date; lt?: Date } | undefined;
  if (dateStr) {
    const start = new Date(dateStr + "T00:00:00.000Z");
    const end = new Date(dateStr + "T23:59:59.999Z");
    if (isNaN(start.getTime())) {
      return NextResponse.json({ error: "Invalid date format. Use YYYY-MM-DD." }, { status: 400 });
    }
    dateFilter = { gte: start, lt: end };
  }

  const flights = await prisma.flight.findMany({
    where: {
      flightNumber,
      ...(dateFilter ? { departureDate: dateFilter } : {}),
    },
    include: {
      listings: {
        where: { status: "OPEN" },
        include: {
          user: { select: { id: true, username: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { departureDate: "asc" },
  });

  return NextResponse.json(flights);
}
