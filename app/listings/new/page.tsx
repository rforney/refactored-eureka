"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const SEAT_CLASSES = ["ECONOMY", "BUSINESS", "FIRST"] as const;

function NewListingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [form, setForm] = useState({
    flightNumber: searchParams.get("flightNumber") ?? "",
    departureDate: searchParams.get("date") ?? "",
    origin: "",
    destination: "",
    seatNumber: "",
    seatClass: "ECONOMY" as (typeof SEAT_CLASSES)[number],
    notes: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        flightNumber: form.flightNumber.toUpperCase().trim(),
        origin: form.origin.toUpperCase().trim(),
        destination: form.destination.toUpperCase().trim(),
        seatNumber: form.seatNumber.toUpperCase().trim(),
      }),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Failed to create listing.");
      return;
    }

    const listing = await res.json();
    router.push(`/listings/${listing.id}`);
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Post your seat</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="flightNumber">Flight number *</label>
            <input
              id="flightNumber"
              name="flightNumber"
              type="text"
              className="input uppercase"
              placeholder="AA1234"
              value={form.flightNumber}
              onChange={handleChange}
              required
              maxLength={10}
            />
          </div>
          <div>
            <label className="label" htmlFor="departureDate">Departure date *</label>
            <input
              id="departureDate"
              name="departureDate"
              type="date"
              className="input"
              value={form.departureDate}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="origin">From (IATA code) *</label>
            <input
              id="origin"
              name="origin"
              type="text"
              className="input uppercase"
              placeholder="JFK"
              value={form.origin}
              onChange={handleChange}
              required
              maxLength={5}
            />
          </div>
          <div>
            <label className="label" htmlFor="destination">To (IATA code) *</label>
            <input
              id="destination"
              name="destination"
              type="text"
              className="input uppercase"
              placeholder="LAX"
              value={form.destination}
              onChange={handleChange}
              required
              maxLength={5}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="seatNumber">Your seat *</label>
            <input
              id="seatNumber"
              name="seatNumber"
              type="text"
              className="input uppercase"
              placeholder="14A"
              value={form.seatNumber}
              onChange={handleChange}
              required
              maxLength={6}
            />
          </div>
          <div>
            <label className="label" htmlFor="seatClass">Seat class *</label>
            <select
              id="seatClass"
              name="seatClass"
              className="input"
              value={form.seatClass}
              onChange={handleChange}
            >
              {SEAT_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0) + c.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="notes">
            Notes <span className="text-gray-400 font-normal">(optional — describe what you&apos;re looking for)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            className="input resize-none"
            rows={3}
            placeholder="e.g. Looking for a window seat, happy to swap with middle/aisle near the front"
            value={form.notes}
            onChange={handleChange}
            maxLength={500}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Posting…" : "Post listing"}
        </button>
      </form>
    </div>
  );
}

export default function NewListingPage() {
  return (
    <Suspense>
      <NewListingForm />
    </Suspense>
  );
}
