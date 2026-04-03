import Link from "next/link";
import StatusBadge from "./StatusBadge";

interface Listing {
  id: string;
  seatNumber: string;
  seatClass: string;
  notes?: string | null;
  status: string;
  user: { id: string; username: string };
  flight: {
    flightNumber: string;
    departureDate: string;
    origin: string;
    destination: string;
  };
}

export default function ListingCard({
  listing,
  showActions,
}: {
  listing: Listing;
  showActions?: boolean;
}) {
  const depDate = new Date(listing.flight.departureDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-lg font-semibold text-gray-900">
              Seat {listing.seatNumber}
            </span>
            <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-medium">
              {listing.seatClass}
            </span>
            <StatusBadge status={listing.status} />
          </div>
          <p className="text-sm text-gray-500 mb-1">
            {listing.flight.flightNumber} &middot; {listing.flight.origin} &rarr;{" "}
            {listing.flight.destination} &middot; {depDate}
          </p>
          <p className="text-sm text-gray-500">
            Posted by{" "}
            <span className="font-medium text-gray-700">@{listing.user.username}</span>
          </p>
          {listing.notes && (
            <p className="mt-2 text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
              {listing.notes}
            </p>
          )}
        </div>

        {showActions !== false && (
          <Link
            href={`/listings/${listing.id}`}
            className="btn-secondary text-sm shrink-0"
          >
            View
          </Link>
        )}
      </div>
    </div>
  );
}
