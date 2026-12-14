import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { isRecoveryLink, saveRecoveredPassword } from "@/lib/password-reset";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset password - POM" },
    { name: "description", content: "Choose a new password for your POM account." },
    { property: "og:title", content: "Reset password - POM" },
    { property: "og:description", content: "Choose a new password for your POM account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [state, setState] = useState<"checking" | "ready" | "invalid" | "done">("checking");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recovery = useRef<boolean | null>(null);

  useEffect(() => {
    let active = true;
    // Capture the recovery marker before the auth client consumes and removes the hash.
    recovery.current ??= isRecoveryLink(window.location.hash);
    async function checkLink() {
      if (!recovery.current) {
        setState("invalid");
        return;
      }
      try {
        // The client automatically exchanges the email link's tokens during initialization.
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (active) setState(!sessionError && data.session ? "ready" : "invalid");
      } catch {
        if (active) setState("invalid");
      }
    }
    void checkLink();
    return () => { active = false; };
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting || state !== "ready") return;
    setSubmitting(true);
    setError(null);
    try {
      await saveRecoveredPassword(supabase, password, confirmation);
      setPassword("");
      setConfirmation("");
      setState("done");
      // End the temporary recovery session; the user signs in with their new password.
      await supabase.auth.signOut({ scope: "local" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't reset your password. Please request a new link and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell eyebrow="Account recovery" title={state === "done" ? "Password updated" : "Reset your password"}
      subtitle={state === "done" ? "You can now sign in with your new password." : "Choose a new password for your POM account."}>
      {state === "checking" && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Checking your reset link...</p>}
      {state === "invalid" && <div role="alert" className="space-y-4 rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">This reset link is invalid or expired. Request a new link to continue.</p>
        <Button asChild className="w-full rounded-full"><Link to="/forgot-password">Request a new reset link</Link></Button>
      </div>}
      {state === "ready" && <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="new-password">New password</Label>
          <Input id="new-password" type="password" autoComplete="new-password" minLength={6} required
            value={password} onChange={(event) => setPassword(event.target.value)} />
          <p className="text-xs text-muted-foreground">Use at least 6 characters.</p>
        </div>
        <div className="space-y-2"><Label htmlFor="confirm-password">Confirm new password</Label>
          <Input id="confirm-password" type="password" autoComplete="new-password" minLength={6} required
            value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
        </div>
        {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={submitting} className="w-full rounded-full">
          {submitting && <Loader2 className="size-4 animate-spin" />}{submitting ? "Updating..." : "Update password"}
        </Button>
      </form>}
      {state === "done" && <div role="status" className="flex items-center gap-2 rounded-xl border bg-card p-4 text-sm"><CheckCircle2 className="size-5 text-primary" />Your password has been changed successfully.</div>}
      <p className="text-center text-sm"><Link to="/sign-in" className="font-medium text-primary hover:underline">Back to sign in</Link></p>
    </AuthShell>
  );
}