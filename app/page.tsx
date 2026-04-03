"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [flightNumber, setFlightNumber] = useState("");
  const [date, setDate] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!flightNumber.trim()) return;
    const params = new URLSearchParams({
      flightNumber: flightNumber.trim().toUpperCase(),
    });
    if (date) params.set("date", date);
    router.push(`/search?${params.toString()}`);
  }

  return (
    <div className="max-w-2xl mx-auto text-center py-16">
      <h1 className="text-4xl font-bold text-gray-900 mb-3">
        Exchange your flight seat
      </h1>
      <p className="text-lg text-gray-500 mb-10">
        Find passengers on your flight and swap seats — no fees, no hassle.
      </p>

      <form
        onSubmit={handleSearch}
        className="card flex flex-col sm:flex-row gap-3 items-end"
      >
        <div className="flex-1 text-left">
          <label className="label" htmlFor="flightNumber">
            Flight number
          </label>
          <input
            id="flightNumber"
            type="text"
            placeholder="e.g. AA1234"
            className="input uppercase"
            value={flightNumber}
            onChange={(e) => setFlightNumber(e.target.value)}
            required
          />
        </div>
        <div className="text-left">
          <label className="label" htmlFor="date">
            Date <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            id="date"
            type="date"
            className="input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary whitespace-nowrap">
          Search flight
        </button>
      </form>

      <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
        {[
          {
            title: "Search your flight",
            desc: "Enter your flight number and date to find other passengers looking to swap.",
          },
          {
            title: "Post your seat",
            desc: "List your seat with your preferences so others on your flight can find you.",
          },
          {
            title: "Message & swap",
            desc: "Chat with other passengers and coordinate the exchange directly.",
          },
        ].map((item) => (
          <div key={item.title} className="card">
            <h3 className="font-semibold text-gray-900 mb-1">{item.title}</h3>
            <p className="text-sm text-gray-500">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
