import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { requestPasswordReset } from "@/lib/password-reset";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [
    { title: "Forgot password - POM" },
    { name: "description", content: "Request a password reset link for your POM account." },
    { property: "og:title", content: "Forgot password - POM" },
    { property: "og:description", content: "Request a password reset link for your POM account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await requestPasswordReset(supabase, email, window.location.origin);
      setSent(true);
    } catch {
      setError("We couldn't send the reset link. Please try again in a few minutes.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell eyebrow="Account recovery" title={sent ? "Check your email" : "Forgot your password?"}
      subtitle={sent ? "If an account exists for that email, you'll receive a password reset link. Check your spam folder too." : "Enter your account email and we'll send you a reset link."}>
      {sent ? (
        <div role="status" className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
          Open the link in your email to choose a new password. If it expires, request a new link.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reset-email">Email</Label>
            <Input id="reset-email" type="email" autoComplete="email" placeholder="you@company.co"
              value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
          {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={submitting} className="w-full rounded-full">
            {submitting ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
            {submitting ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      )}
      {sent && <Button variant="outline" className="w-full rounded-full" onClick={() => setSent(false)}>Request another link</Button>}
      <p className="text-center text-sm"><Link to="/sign-in" className="font-medium text-primary hover:underline">Back to sign in</Link></p>
    </AuthShell>
  );
}