import { Nav } from "@/components/nav"
import { requirePageSession } from "@/lib/page-session"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePageSession()
  return (
    <>
      <Nav role={session.user.role} />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  )
}