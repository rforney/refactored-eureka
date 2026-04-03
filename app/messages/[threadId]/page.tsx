import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import StatusBadge from "@/app/components/StatusBadge";
import MessageThread from "@/app/components/MessageThread";

export default async function ThreadPage({
  params,
}: {
  params: { threadId: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const thread = await prisma.messageThread.findUnique({
    where: { id: params.threadId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { sender: { select: { id: true, username: true } } },
      },
      listing: {
        include: {
          flight: true,
          user: { select: { id: true, username: true } },
        },
      },
    },
  });

  if (!thread) notFound();

  const isParticipant =
    thread.initiatorId === session.user.id ||
    thread.listing.userId === session.user.id;

  if (!isParticipant) notFound();

  const { listing } = thread;
  const depDate = new Date(listing.flight.departureDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-4">
        <Link href="/messages" className="text-sm text-blue-600 hover:underline">
          &larr; Back to inbox
        </Link>
      </div>

      <div className="card mb-4 py-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <p className="font-semibold text-gray-900">
              {listing.flight.flightNumber} &middot; Seat {listing.seatNumber}
            </p>
            <p className="text-sm text-gray-500">
              {listing.flight.origin} &rarr; {listing.flight.destination} &middot; {depDate}
            </p>
          </div>
          <StatusBadge status={listing.status} />
          <Link
            href={`/listings/${listing.id}`}
            className="ml-auto text-sm text-blue-600 hover:underline"
          >
            View listing
          </Link>
        </div>
        <p className="text-sm text-gray-500 mt-2">
          Conversation with{" "}
          <span className="font-medium text-gray-800">
            @{listing.userId === session.user.id
              ? thread.listing.user.username  // we are the owner; other party is initiator
              : listing.user.username}
          </span>
        </p>
      </div>

      <div className="card">
        <MessageThread
          threadId={thread.id}
          listingId={listing.id}
          initialMessages={thread.messages.map((m) => ({
            ...m,
            createdAt: m.createdAt.toISOString(),
          }))}
          currentUserId={session.user.id}
        />
      </div>
    </div>
  );
}
