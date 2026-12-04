import type { Metadata } from "next"

import { ResetPasswordForm } from "@/components/auth/reset-password-form"
import { Footer } from "@/components/landing/Footer"
import { Navbar } from "@/components/landing/Navbar"

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new ScholarPath password.",
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const params = await searchParams
  return (
    <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 pt-16">
        <section className="w-full max-w-[480px] rounded-2xl border border-surface-container-high bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-[28px] font-bold">Reset your password</h1>
          <ResetPasswordForm token={params.token} className="mt-6 flex flex-col gap-4" />
        </section>
      </main>
      <Footer />
    </div>
  )
}
