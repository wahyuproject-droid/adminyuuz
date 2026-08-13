"use client";

import { ShieldPlus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Account = {
  user_id: string;
  role: string;
  created_at: string;
  profile: { full_name: string | null; email: string | null } | null;
};

export function AdminRoleManager({ accounts }: { accounts: Account[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function change(email: string, role: string) {
    if (role === "remove" && !confirm("Hapus akses admin akun ini?")) return;
    setBusy(true);
    const response = await fetch("/api/admin/roles", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    const body = await response.json();
    setMessage(response.ok ? "Role admin berhasil diperbarui." : body.error);
    setBusy(false);
    if (response.ok) router.refresh();
  }

  return (
    <section className="panel settings-card admin-roles">
      <div className="settings-title">
        <ShieldPlus />
        <div><h2>Akun admin</h2><p>Hanya super_admin yang dapat mengubah role.</p></div>
      </div>
      <form onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void change(String(form.get("email")), String(form.get("role")));
      }}>
        <input name="email" type="email" placeholder="email pengguna yang sudah terdaftar" required />
        <select name="role"><option value="admin">admin</option><option value="super_admin">super_admin</option></select>
        <button className="admin-button primary" disabled={busy}>TAMBAH ADMIN</button>
      </form>
      <div className="role-list">
        {accounts.map((account) => (
          <div key={account.user_id}>
            <span><strong>{account.profile?.full_name || "Administrator"}</strong><small>{account.profile?.email}</small></span>
            <select aria-label={`Role ${account.profile?.email}`} value={account.role} disabled={busy} onChange={(event) => void change(account.profile?.email || "", event.target.value)}>
              <option value="admin">admin</option><option value="super_admin">super_admin</option>
            </select>
            <button onClick={() => void change(account.profile?.email || "", "remove")} aria-label="Hapus akses admin"><Trash2 /></button>
          </div>
        ))}
      </div>
      {message && <p className="inline-message">{message}</p>}
    </section>
  );
}
