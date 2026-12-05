"use client";

import { useEffect, useState } from "react";

import AdminShellAccessDenied from "./admin-access-denied";
import DashboardShell, { type DashboardRole } from "@/components/dashboard/dashboard-shell";
import { getAuthenticatedAccount } from "@/lib/auth-state";

export default function AdminWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const [account, setAccount] = useState<{
    role: DashboardRole;
    name: string;
    email: string;
  } | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getAuthenticatedAccount()
      .then((value) => {
        if (!cancelled && value && (value.role === "admin" || value.role === "super_admin")) {
          setAccount({
            role: value.role,
            name: value.name,
            email: value.email,
          });
        }
        if (!cancelled) setChecked(true);
      })
      .catch(() => {
        if (!cancelled) setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!checked) return null;

  if (!account) return <AdminShellAccessDenied />;

  return (
    <DashboardShell role={account.role} name={account.name} email={account.email}>
      {children}
    </DashboardShell>
  );
}
