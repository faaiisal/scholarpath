import type { Metadata } from "next"

import AdminWrapper from "@/components/admin/AdminWrapper"

export const metadata: Metadata = {
  title: "Applicants | Admin",
};

export const dynamic = "force-dynamic";

export default function ApplicantsPage() {
  return (
    <AdminWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Applicant Management</h1>
          <p className="text-[#6b6a63]">
            View and manage applicant accounts. Promote eligible applicants to
            admin.
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-container-high">
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Name
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Email
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Role
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Status
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-surface-container-high">
                  <td className="py-3 px-4 font-body-md text-body-md">
                    Demo Applicant
                  </td>
                  <td className="py-3 px-4 font-body-md text-body-md text-[#6b6a63]">
                    applicant@example.test
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-on-surface bg-surface-container-low">
                      Applicant
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-on-surface bg-surface-container-low">
                      Active
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      className="rounded-lg bg-primary-container px-3 py-1.5 text-[10px] font-bold text-on-surface transition-all hover:bg-[#e8ce09]"
                    >
                      Promote to Admin
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-[#6b6a63] text-sm">
          Applicant data is fetched from the server. Promotion requires Super
          Admin privileges and writes an immutable audit record.
        </p>
      </div>
    </AdminWrapper>
  )
}
