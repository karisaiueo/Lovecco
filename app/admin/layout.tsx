import { redirect } from "next/navigation";
import { getSessionUser } from "../lib/session";

// Layout admin: melindungi seluruh halaman di /admin.
// User non-admin tidak dapat membuka dashboard admin meskipun
// mengetik URL secara langsung.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sessionUser = await getSessionUser();

  if (!sessionUser || sessionUser.role !== "admin") {
    redirect("/?tab=login");
  }

  return <div className="min-h-screen bg-[#FFFBEF]">{children}</div>;
}