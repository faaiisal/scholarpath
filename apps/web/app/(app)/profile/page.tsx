"use client";
import { useEffect, useState } from "react";

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ name: "", nationality: "", residence: "", email: "" });

  async function load() {
    const res = await fetch("/api/profile");
    const p = await res.json();
    setProfile(p);
    setForm({ name: p.name, nationality: p.nationality, residence: p.residence, email: p.email ?? "" });
  }
  useEffect(() => { load(); }, []);

  async function save() {
    await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    await load();
  }

  if (!profile) return <div>Loading...</div>;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Profile & transcript match</h1>
      <div className="rounded-lg border p-4 space-y-2">
        <h2 className="font-semibold">Edit profile</h2>
        <input className="w-full rounded border px-3 py-1.5 text-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" />
        <input className="w-full rounded border px-3 py-1.5 text-sm" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} placeholder="Nationality" />
        <input className="w-full rounded border px-3 py-1.5 text-sm" value={form.residence} onChange={(e) => setForm({ ...form, residence: e.target.value })} placeholder="Residence" />
        <input className="w-full rounded border px-3 py-1.5 text-sm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" />
        <button className="rounded border px-3 py-1.5 text-sm" onClick={save}>Save</button>
      </div>
      <div className="rounded-lg border p-4">
        <h2 className="font-semibold">Degrees</h2>
        {profile.degrees.map((d: any) => (
          <div key={d.id} className="text-sm mt-2">
            <div className="font-medium">{d.title} — {d.institution}</div>
            <div>CGPA {d.cgpa}/{d.scale} · local credits {d.localCredits} · earned {d.earnedCredits ?? "?"} · waived {d.waivedCredits ?? 0}</div>
            {d.discrepancyNote && <div className="text-xs text-amber-600">{d.discrepancyNote}</div>}
          </div>
        ))}
      </div>
      <div className="rounded-lg border p-4">
        <h2 className="font-semibold">Courses</h2>
        <p className="text-xs text-muted-foreground">162 local credits are not automatically 162 ECTS; equivalence is programme-specific.</p>
        <div className="mt-2 space-y-1">
          {profile.courses.map((c: any) => (
            <div key={c.id} className="text-xs border-b py-1">
              {c.name} · {c.degreeId} · {c.localCredits} cr · {c.grade ?? "no grade"} · {c.status} · {c.source}
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-lg border p-4 text-xs">
        <h2 className="font-semibold text-sm">Verification notes</h2>
        <ul>{profile.verificationNotes.map((n: string, i: number) => <li key={i}>{n}</li>)}</ul>
      </div>
    </div>
  );
}