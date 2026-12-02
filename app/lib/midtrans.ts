// @ts-ignore -- midtrans-client tidak punya type declaration
import midtransClient from "midtrans-client";

const serverKey = process.env.MIDTRANS_SERVER_KEY;

if (!serverKey) {
  throw new Error("MIDTRANS_SERVER_KEY belum diset.");
}

export const snap = new midtransClient.Snap({
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
  serverKey,
  clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY,
});

export { serverKey as midtransServerKey };