import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import StatusBadge from "@/app/components/StatusBadge";
import MessageButton from "./MessageButton";

export default async function ListingDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);

  const listing = await prisma.seatListing.findUnique({
    where: { id: params.id },
    include: {
      flight: true,
      user: { select: { id: true, username: true } },
    },
  });

  if (!listing) notFound();

  const depDate = new Date(listing.flight.departureDate).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  // Check if logged-in user can message (has their own OPEN listing on this flight)
  let canMessage = false;
  if (session && session.user.id !== listing.userId && listing.status === "OPEN") {
    const ownListing = await prisma.seatListing.findFirst({
      where: {
        userId: session.user.id,
        flightId: listing.flightId,
        status: "OPEN",
      },
    });
    canMessage = !!ownListing;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-4">
        <Link
          href={`/search?flightNumber=${listing.flight.flightNumber}`}
          className="text-sm text-blue-600 hover:underline"
        >
          &larr; Back to {listing.flight.flightNumber}
        </Link>
      </div>

      <div className="card mb-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <h1 className="text-2xl font-bold">Seat {listing.seatNumber}</h1>
              <span className="text-sm bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-medium">
                {listing.seatClass}
              </span>
              <StatusBadge status={listing.status} />
            </div>
            <p className="text-gray-600">
              <strong>{listing.flight.flightNumber}</strong> &middot;{" "}
              {listing.flight.origin} &rarr; {listing.flight.destination}
            </p>
            <p className="text-gray-500 text-sm">{depDate}</p>
          </div>
        </div>

        {listing.notes && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm font-medium text-gray-700 mb-1">Notes from owner</p>
            <p className="text-sm text-gray-600">{listing.notes}</p>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-sm text-gray-500">
            Posted by{" "}
            <span className="font-medium text-gray-800">@{listing.user.username}</span>
          </p>
        </div>
      </div>

      {session?.user.id === listing.userId ? (
        <div className="card bg-blue-50 border-blue-200">
          <p className="text-sm text-blue-700 font-medium mb-2">This is your listing</p>
          <div className="flex gap-2 flex-wrap">
            <Link href="/listings/me" className="btn-secondary text-sm">
              Manage my listings
            </Link>
          </div>
        </div>
      ) : listing.status !== "OPEN" ? (
        <div className="card bg-gray-50 border-gray-200 text-center text-gray-500">
          This listing is no longer open for exchange.
        </div>
      ) : !session ? (
        <div className="card text-center text-gray-600">
          <p className="mb-3">Want to swap seats with this passenger?</p>
          <Link href="/login" className="btn-primary inline-block">
            Sign in to message
          </Link>
        </div>
      ) : !canMessage ? (
        <div className="card bg-amber-50 border-amber-200">
          <p className="text-sm text-amber-800 font-medium">
            You need to post your own seat on this flight before you can message this passenger.
          </p>
          <Link
            href={`/listings/new?flightNumber=${listing.flight.flightNumber}&date=${listing.flight.departureDate.toISOString().split("T")[0]}`}
            className="btn-primary inline-block mt-3 text-sm"
          >
            Post my seat
          </Link>
        </div>
      ) : (
        <MessageButton listingId={listing.id} />
      )}
    </div>
  );
}
