import { useState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { apiClient, apiError } from "@/services/api-client";

export default function ChangePasswordForm({ onChanged }: { onChanged: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="text-xl font-semibold">Change password</h2>
      <p className="text-sm text-muted-foreground">For your security, changing your password signs you out of existing sessions.</p>
      <form className="max-w-md space-y-3" onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        setError("");
        if (next.length < 8 || !next.trim() || new TextEncoder().encode(next).length > 72) {
          setError("Use a non-blank password of 8 or more characters and at most 72 bytes."); return;
        }
        if (next !== confirm) { setError("Passwords do not match."); return; }
        setBusy(true);
        try {
          await apiClient.post("/auth/change-password", { currentPassword: current, newPassword: next });
          setCurrent(""); setNext(""); setConfirm(""); onChanged();
        } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
      }}>
        <label htmlFor="current-password" className="block text-sm font-medium">Current password</label>
        <PasswordInput id="current-password" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <label htmlFor="settings-new-password" className="block text-sm font-medium">New password</label>
        <PasswordInput id="settings-new-password" required autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        <label htmlFor="settings-confirm-password" className="block text-sm font-medium">Confirm new password</label>
        <PasswordInput id="settings-confirm-password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Changing…" : "Change password"}</Button>
      </form>
    </section>
  );
}
