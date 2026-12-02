export async function GET() {
  try {
    const response = await fetch(
      "https://rajaongkir.komerce.id/api/v1/destination/domestic-destination?search=malang&limit=5&offset=0",
      {
        headers: {
          key: process.env.RAJAONGKIR_API_KEY || "",
        },
      }
    );

    const data = await response.json();

    return Response.json(data);
  } catch (error) {
    return Response.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Terjadi kesalahan",
      },
      { status: 500 }
    );
  }
}