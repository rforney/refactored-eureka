import { prisma } from "@/app/lib/prisma";
import Link from "next/link";
import ListingCard from "@/app/components/ListingCard";

interface SearchParams {
  flightNumber?: string;
  date?: string;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const flightNumber = searchParams.flightNumber?.toUpperCase().trim();
  const dateStr = searchParams.date;

  if (!flightNumber) {
    return (
      <div className="text-center py-16 text-gray-500">
        Enter a flight number to search.
      </div>
    );
  }

  let dateFilter: { gte?: Date; lt?: Date } | undefined;
  if (dateStr) {
    dateFilter = {
      gte: new Date(dateStr + "T00:00:00.000Z"),
      lt: new Date(dateStr + "T23:59:59.999Z"),
    };
  }

  const flights = await prisma.flight.findMany({
    where: {
      flightNumber,
      ...(dateFilter ? { departureDate: dateFilter } : {}),
    },
    include: {
      listings: {
        where: { status: "OPEN" },
        include: { user: { select: { id: true, username: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { departureDate: "asc" },
  });

  const totalListings = flights.reduce((sum, f) => sum + f.listings.length, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Flight {flightNumber}
            {dateStr && (
              <span className="text-gray-400 font-normal ml-2 text-lg">
                &mdash;{" "}
                {new Date(dateStr + "T00:00:00.000Z").toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </span>
            )}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {totalListings === 0
              ? "No open seat listings found."
              : `${totalListings} open seat listing${totalListings === 1 ? "" : "s"}`}
          </p>
        </div>
        <Link href="/listings/new" className="btn-primary">
          Post your seat
        </Link>
      </div>

      {flights.length === 0 && (
        <div className="card text-center py-12 text-gray-500">
          <p className="text-lg mb-2">No listings found for {flightNumber}.</p>
          <p className="text-sm">Be the first to post your seat on this flight.</p>
          <Link href="/listings/new" className="btn-primary inline-block mt-4">
            Post your seat
          </Link>
        </div>
      )}

      {flights.map((flight) => (
        <div key={flight.id} className="mb-8">
          {flights.length > 1 && (
            <h2 className="text-sm font-medium text-gray-500 mb-3">
              {flight.origin} &rarr; {flight.destination} &middot;{" "}
              {new Date(flight.departureDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC",
              })}
            </h2>
          )}

          {flight.listings.length === 0 ? (
            <p className="text-gray-400 text-sm">No open listings for this departure.</p>
          ) : (
            <div className="space-y-4">
              {flight.listings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={{
                    ...listing,
                    flight: {
                      flightNumber: flight.flightNumber,
                      departureDate: flight.departureDate.toISOString(),
                      origin: flight.origin,
                      destination: flight.destination,
                    },
                  }}
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
