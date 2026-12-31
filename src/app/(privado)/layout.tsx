import { requirePrivateAccess } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PrivateLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requirePrivateAccess();
  return children;
}
