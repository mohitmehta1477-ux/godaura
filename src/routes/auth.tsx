import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { rememberAfterSignin } from "@/lib/auth-intent";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: "checkout" } => (search['redirect'] === "checkout" ? { redirect: "checkout" } : {}),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Sign in — The Goddess Aura" },
      { name: "description", content: "Sign in with a one-time code we email you — no password needed." },
      { property: "og:title", content: "Sign in — The Goddess Aura" },
      { property: "og:description", content: "Enter the code from your inbox to sign in." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { redirect } = Route.useSearch();
  const destination = redirect === "checkout" ? "/checkout" : "/";
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [adminLogin, setAdminLogin] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate({ to: adminLogin ? "/admin" : destination, replace: true });
  }, [user, navigate, destination, adminLogin]);

  async function sendLink(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    try {
      if (redirect === "checkout") rememberAfterSignin(destination);
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/signin`,
        },
      });
      if (error) throw error;
      setSent(true);
      setCode("");
      toast.success("Check your inbox — we've emailed your sign-in code");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the sign-in code");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    const token = code.replace(/\D/g, "");
    if (token.length < 4) {
      toast.error("Enter the code from your email");
      return;
    }
    setVerifying(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: "email" });
    setVerifying(false);
    if (error) {
      toast.error("That code is wrong or has expired. Check the email or send a new code.");
      return;
    }
    toast.success("Signed in");
  }


  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <div className="text-center">
        <p className="eyebrow">The Goddess Aura</p>
        <h1 className="mt-2 font-display text-4xl">Sign in with email code</h1>
        <div className="gold-rule mx-auto mt-4" />
        <p className="mt-4 text-sm text-muted-foreground">
          No password needed — we email you a one-time code. Type it here and you're in.
          New here? An account is created automatically.
        </p>
      </div>

      {!sent ? (
        <form onSubmit={sendLink} className="mt-10 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Sending…" : "Email me a code"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Didn't get the email? Please check your Spam / Junk folder too.
          </p>
        </form>
      ) : (
        <div className="mt-10 border border-border bg-card p-6">
          <div className="text-center">
            <MailCheck className="mx-auto h-8 w-8 text-primary" />
            <h2 className="mt-3 text-lg">Enter your code</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              We've emailed a one-time code to <b>{email}</b>.
            </p>
          </div>
          <form onSubmit={verifyCode} className="mt-5 space-y-3">
            <Label htmlFor="otp-code" className="sr-only">Sign-in code</Label>
            <Input
              id="otp-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={8}
              placeholder="Enter code"
              className="text-center text-2xl tracking-[0.5em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
            />
            <Button type="submit" className="w-full" disabled={verifying || code.length < 4}>
              {verifying ? "Checking…" : "Verify & sign in"}
            </Button>
          </form>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Nothing yet? Check your Spam / Junk or Promotions folder. The code works for 10 minutes.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" disabled={busy} onClick={() => sendLink()}>
              {busy ? "Sending…" : "Send a new code"}
            </Button>
            <Button variant="ghost" className="flex-1" onClick={() => { setSent(false); setEmail(""); setCode(""); }}>
              Use a different email
            </Button>
          </div>
        </div>
      )}


      <PasswordSignIn onStart={setAdminLogin} />
    </div>
  );
}

function PasswordSignIn({ onStart }: { onStart: (admin: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    onStart(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      onStart(false);
      toast.error("Wrong email or password");
      return;
    }
    toast.success("Signed in");
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-6 w-full text-center text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        Store admin? Sign in with password
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4 border border-border bg-card p-6">
      <p className="eyebrow text-center">Admin sign in</p>
      <div className="space-y-2">
        <Label htmlFor="admin-email">Email</Label>
        <Input id="admin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="admin-password">Password</Label>
        <Input id="admin-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
