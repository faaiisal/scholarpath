import DashboardShell from "@/components/dashboard/dashboard-shell";
import { requirePageSession } from "@/lib/page-session";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requirePageSession();
  const role = session.user.role === "admin" || session.user.role === "super_admin"
    ? session.user.role
    : "applicant";

  return (
    <DashboardShell
      role={role}
      name={session.user.name ?? "Applicant"}
      email={session.user.email ?? ""}
    >
      {children}
    </DashboardShell>
  );
}
