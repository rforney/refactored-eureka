"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Navbar() {
  const { data: session } = useSession();
  const router = useRouter();
  const [flightNum, setFlightNum] = useState("");
  const [date, setDate] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!flightNum.trim()) return;
    const params = new URLSearchParams({ flightNumber: flightNum.trim().toUpperCase() });
    if (date) params.set("date", date);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4 flex-wrap">
        <Link href="/" className="text-xl font-bold text-blue-600 shrink-0">
          SeatSwap
        </Link>

        <form onSubmit={handleSearch} className="flex gap-2 flex-1 min-w-0">
          <input
            type="text"
            placeholder="Flight (e.g. AA1234)"
            value={flightNum}
            onChange={(e) => setFlightNum(e.target.value)}
            className="input flex-1 min-w-0 text-sm py-1.5"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input w-36 text-sm py-1.5"
          />
          <button type="submit" className="btn-primary text-sm py-1.5 px-3 shrink-0">
            Search
          </button>
        </form>

        <div className="flex items-center gap-3 shrink-0">
          {session ? (
            <>
              <Link href="/listings/new" className="text-sm text-gray-600 hover:text-blue-600">
                Post Seat
              </Link>
              <Link href="/listings/me" className="text-sm text-gray-600 hover:text-blue-600">
                My Listings
              </Link>
              <Link href="/messages" className="text-sm text-gray-600 hover:text-blue-600">
                Messages
              </Link>
              <span className="text-sm text-gray-500">@{session.user.username}</span>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="text-sm text-red-500 hover:text-red-700"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-gray-600 hover:text-blue-600">
                Sign in
              </Link>
              <Link href="/register" className="btn-primary text-sm py-1.5 px-3">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
