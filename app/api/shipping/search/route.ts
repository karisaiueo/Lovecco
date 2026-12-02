import { NextResponse } from "next/server";
import { searchDestinations, ShippingRouteError } from "../../../lib/shipping";

// GET /api/shipping/search?q=...
// Place Autocomplete sederhana berbasis Nominatim/OpenStreetMap.
// Mengembalikan maksimal 5 rekomendasi alamat beserta koordinat.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") ?? "";

    if (query.trim().length < 3) {
      return NextResponse.json({ data: [] });
    }

    const data = await searchDestinations(query);

    return NextResponse.json({ data });
  } catch (error) {
    if (error instanceof ShippingRouteError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status }
      );
    }

    console.error("GET /api/shipping/search error:", error);
    return NextResponse.json(
      { message: "Pencarian alamat gagal. Coba lagi beberapa saat." },
      { status: 502 }
    );
  }
}