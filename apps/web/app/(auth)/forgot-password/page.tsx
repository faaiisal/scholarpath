import type { Metadata } from "next"

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"
import { Footer } from "@/components/landing/Footer"
import { Navbar } from "@/components/landing/Navbar"

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a ScholarPath password reset.",
}

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 pt-16">
        <section className="w-full max-w-[480px] rounded-2xl border border-surface-container-high bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-[28px] font-bold">Forgot your password?</h1>
          <p className="mt-2 text-[#6b6a63]">Enter your email address and we will send reset instructions if an account exists.</p>
          <ForgotPasswordForm className="mt-6 flex flex-col gap-4" />
        </section>
      </main>
      <Footer />
    </div>
  )
}
