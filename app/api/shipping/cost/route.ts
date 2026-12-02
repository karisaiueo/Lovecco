import { NextResponse } from "next/server";

interface ShippingCostRequest {
  origin?: unknown;
  destination?: unknown;
  weight?: unknown;
  courier?: unknown;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ShippingCostRequest;

    const origin = Number(body.origin);
    const destination = Number(body.destination);
    const weight = Number(body.weight);
    const courier =
      typeof body.courier === "string" ? body.courier.trim() : "";

    if (!Number.isInteger(origin) || origin <= 0) {
      return NextResponse.json(
        { message: "Origin RajaOngkir tidak valid." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(destination) || destination <= 0) {
      return NextResponse.json(
        { message: "Destination RajaOngkir tidak valid." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(weight) || weight <= 0) {
      return NextResponse.json(
        { message: "Berat paket tidak valid." },
        { status: 400 }
      );
    }

    if (!courier) {
      return NextResponse.json(
        { message: "Kurir belum dipilih." },
        { status: 400 }
      );
    }

    const apiKey = process.env.RAJAONGKIR_API_KEY;

    if (!apiKey) {
      console.error("RAJAONGKIR_API_KEY belum tersedia.");

      return NextResponse.json(
        { message: "Konfigurasi RajaOngkir belum tersedia di server." },
        { status: 500 }
      );
    }

    const formData = new URLSearchParams();

    formData.set("origin", String(origin));
    formData.set("destination", String(destination));
    formData.set("weight", String(Math.round(weight)));
    formData.set("courier", courier);
    formData.set("price", "lowest");

    const response = await fetch(
      "https://rajaongkir.komerce.id/api/v1/calculate/domestic-cost",
      {
        method: "POST",
        headers: {
          key: apiKey,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
        cache: "no-store",
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("RajaOngkir calculate error:", data);

      return NextResponse.json(
        {
          message:
            data?.meta?.message ||
            "Gagal menghitung ongkos kirim dari RajaOngkir.",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("POST /api/shipping/cost error:", error);

    return NextResponse.json(
      {
        message: "Gagal menghitung ongkos kirim. Coba lagi beberapa saat.",
      },
      { status: 502 }
    );
  }
}