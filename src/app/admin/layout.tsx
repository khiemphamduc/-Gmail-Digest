import { redirect } from "next/navigation";
import { AdminShell } from "~/components/admin/admin-shell";
import { auth } from "~/server/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <AdminShell userEmail={session.user.email ?? "admin@otphub.local"}>
      {children}
    </AdminShell>
  );
}
