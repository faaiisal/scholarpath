import type { Metadata } from "next"

import AdminWrapper from "@/components/admin/AdminWrapper"

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export const dynamic = "force-dynamic";

export default function AdminDashboardPage() {
  return (
    <AdminWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-[#6b6a63]">Overview of platform administration.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
            <p className="font-label-sm text-label-sm text-[#6b6a63] uppercase">
              Total Applicants
            </p>
            <p className="mt-2 text-2xl font-bold">—</p>
          </div>
          <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
            <p className="font-label-sm text-label-sm text-[#6b6a63] uppercase">
              Pending Verification
            </p>
            <p className="mt-2 text-2xl font-bold">—</p>
          </div>
          <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
            <p className="font-label-sm text-label-sm text-[#6b6a63] uppercase">
              Active Admins
            </p>
            <p className="mt-2 text-2xl font-bold">—</p>
          </div>
          <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
            <p className="font-label-sm text-label-sm text-[#6b6a63] uppercase">
              Suspended Accounts
            </p>
            <p className="mt-2 text-2xl font-bold">—</p>
          </div>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
          <h2 className="font-title-md text-title-md font-bold mb-4">
            Recent Activity
          </h2>
          <p className="text-[#6b6a63]">No recent administrative activity.</p>
        </div>
      </div>
    </AdminWrapper>
  )
}
