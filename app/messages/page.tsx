"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatDistanceToNow } from "date-fns";

interface Message {
  body: string;
  createdAt: string;
  sender: { username: string };
}

interface Thread {
  id: string;
  initiatorId: string;
  createdAt: string;
  messages: Message[];
  listing: {
    id: string;
    seatNumber: string;
    status: string;
    userId: string;
    user: { id: string; username: string };
    flight: {
      flightNumber: string;
      departureDate: string;
      origin: string;
      destination: string;
    };
  };
}

function InboxContent() {
  const searchParams = useSearchParams();
  const filterListingId = searchParams.get("listingId");

  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/messages")
      .then((r) => r.json())
      .then((data) => {
        setThreads(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = filterListingId
    ? threads.filter((t) => t.listing.id === filterListingId)
    : threads;

  if (loading) {
    return <div className="text-center py-16 text-gray-400">Loading…</div>;
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">
          {filterListingId ? "Messages for listing" : "Inbox"}
        </h1>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">
          No conversations yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((thread) => {
            const lastMsg = thread.messages[0];
            const depDate = new Date(thread.listing.flight.departureDate).toLocaleDateString(
              "en-US",
              { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }
            );

            return (
              <Link
                key={thread.id}
                href={`/messages/${thread.id}`}
                className="card block hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {thread.listing.flight.flightNumber} &middot; Seat{" "}
                      {thread.listing.seatNumber} &middot; @{thread.listing.user.username}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {thread.listing.flight.origin} &rarr; {thread.listing.flight.destination}{" "}
                      &middot; {depDate}
                    </p>
                    {lastMsg && (
                      <p className="text-sm text-gray-500 mt-1 truncate">
                        <span className="font-medium">@{lastMsg.sender.username}:</span>{" "}
                        {lastMsg.body}
                      </p>
                    )}
                  </div>
                  {lastMsg && (
                    <span className="text-xs text-gray-400 shrink-0">
                      {formatDistanceToNow(new Date(lastMsg.createdAt), { addSuffix: true })}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function InboxPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <Suspense fallback={<div className="text-center py-16 text-gray-400">Loading…</div>}>
        <InboxContent />
      </Suspense>
    </div>
  );
}
