import { NextResponse } from "next/server";
import {
  resolveShippingRoute,
  ShippingRouteError,
} from "../../../lib/shipping";

// POST /api/shipping/route
// Menghitung rute dari lokasi toko ke lokasi tujuan.
// Digunakan oleh ShippingMap untuk menampilkan jarak, durasi,
// dan garis rute pada peta.
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const data = await resolveShippingRoute({
      lat: body.lat,
      lng: body.lng,
      query: body.query,
    });

    return NextResponse.json({ data });
  } catch (error) {
    if (error instanceof ShippingRouteError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status }
      );
    }

    console.error("POST /api/shipping/route error:", error);

    return NextResponse.json(
      { message: "Rute pengiriman gagal dihitung." },
      { status: 502 }
    );
  }
}