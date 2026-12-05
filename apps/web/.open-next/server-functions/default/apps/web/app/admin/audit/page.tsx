import type { Metadata } from "next"

import AdminWrapper from "@/components/admin/AdminWrapper"

export const metadata: Metadata = {
  title: "Audit Logs | Admin",
};

export const dynamic = "force-dynamic";

export default function AuditPage() {
  return (
    <AdminWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Audit Logs</h1>
          <p className="text-[#6b6a63]">
            Immutable record of privileged administrative actions.
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-container-high">
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Time
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Actor
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Action
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Target
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Outcome
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-surface-container-high">
                  <td className="py-3 px-4 font-body-md text-body-md text-[#6b6a63]">
                    —
                  </td>
                  <td className="py-3 px-4 font-body-md text-body-md">—</td>
                  <td className="py-3 px-4 font-body-md text-body-md">—</td>
                  <td className="py-3 px-4 font-body-md text-body-md">—</td>
                  <td className="py-3 px-4 font-body-md text-body-md">—</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[#6b6a63] text-sm">
            Audit entries are written for all permission grants, revocations, admin
            promotions, and applicant data access. Records are append-only and cannot
            be modified or deleted.
          </p>
        </div>
      </div>
    </AdminWrapper>
  )
}
