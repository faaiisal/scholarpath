"use client";

import Link from "next/link";

export default function AdminShellAccessDenied() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
      <header className="flex h-16 items-center border-b border-surface-container-high bg-surface-container-lowest px-4 lg:px-6">
        <span className="font-title-md text-title-md font-bold">ScholarPath</span>
      </header>
      <main className="flex flex-1 items-center justify-center px-4">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">lock</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Access denied</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">
            Admin privileges are required to view this page.
          </p>
          <Link href="/dashboard" className="mt-4 inline-flex rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
            Go to applicant dashboard
          </Link>
        </div>
      </main>
      <footer className="border-t border-surface-container-high px-4 py-4 text-center font-body-sm text-body-sm text-[#8a887f]">
        ScholarPath · Independent scholarship discovery and preparation platform.
      </footer>
    </div>
  );
}
