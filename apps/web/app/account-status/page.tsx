import Link from "next/link"
import { getPageSession } from "@/lib/page-session"

export default async function AccountStatusPage() {
  const session = await getPageSession()
  const status = session?.user.accountStatus
  const inactive = status === "suspended" || status === "deactivated"

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-4">
      <section className="w-full rounded-2xl border border-surface-container-high bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">Account access restricted</h1>
        <p className="mt-3 text-[#6b6a63]">
          {inactive
            ? "This account is currently restricted and cannot access protected ScholarPath resources."
            : "Your account status prevents access to protected ScholarPath resources."}
        </p>
        <Link href="/" className="mt-6 inline-block rounded-lg border px-6 py-3 font-bold">Return to public landing page</Link>
      </section>
    </main>
  )
}
