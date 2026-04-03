"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusBadge from "@/app/components/StatusBadge";

interface Flight {
  flightNumber: string;
  departureDate: string;
  origin: string;
  destination: string;
}

interface Listing {
  id: string;
  seatNumber: string;
  seatClass: string;
  notes?: string | null;
  status: string;
  flight: Flight;
  createdAt: string;
}

const STATUS_OPTIONS = ["OPEN", "PENDING", "EXCHANGED", "CANCELLED"] as const;

export default function MyListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/listings")
      .then((r) => r.json())
      .then((data) => {
        setListings(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function updateStatus(listingId: string, status: string) {
    setUpdating(listingId);
    const res = await fetch(`/api/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setUpdating(null);
    if (res.ok) {
      const updated = await res.json();
      setListings((prev) => prev.map((l) => (l.id === listingId ? { ...l, status: updated.status } : l)));
    }
  }

  if (loading) {
    return <div className="text-center py-16 text-gray-400">Loading…</div>;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My listings</h1>
        <Link href="/listings/new" className="btn-primary">
          Post new seat
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">
          <p className="mb-4">You haven&apos;t posted any seat listings yet.</p>
          <Link href="/listings/new" className="btn-primary inline-block">
            Post your seat
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {listings.map((listing) => {
            const depDate = new Date(listing.flight.departureDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            });

            return (
              <div key={listing.id} className="card">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold text-lg">Seat {listing.seatNumber}</span>
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-medium">
                        {listing.seatClass}
                      </span>
                      <StatusBadge status={listing.status} />
                    </div>
                    <p className="text-sm text-gray-500">
                      {listing.flight.flightNumber} &middot; {listing.flight.origin} &rarr;{" "}
                      {listing.flight.destination} &middot; {depDate}
                    </p>
                    {listing.notes && (
                      <p className="mt-2 text-sm text-gray-600">{listing.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <Link href={`/messages?listingId=${listing.id}`} className="btn-secondary text-sm">
                      Messages
                    </Link>
                    <select
                      className="input text-sm py-1.5 w-auto"
                      value={listing.status}
                      disabled={updating === listing.id}
                      onChange={(e) => updateStatus(listing.id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0) + s.slice(1).toLowerCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
