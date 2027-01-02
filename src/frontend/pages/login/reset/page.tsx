import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/primitives";

export default function ResetPasswordPage() {
  const token = useLocation().hash.slice(1);
  const validToken = /^[A-Za-z0-9_-]{43}$/.test(token);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signInPath, setSignInPath] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmation) {
      setError("The passwords must match.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset", token, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      window.history.replaceState(window.history.state, "", "/login/reset");
      setPassword("");
      setConfirmation("");
      setSignInPath(result.signInPath);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not reset your password.");
    } finally {
      setLoading(false);
    }
  }

  const field = "mt-1 w-full rounded-lg border bg-transparent px-3 py-2";
  return (
    <main className="mx-auto max-w-md space-y-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">{signInPath ? "Password updated" : "Choose a new password"}</h1>
      {signInPath ? (
        <Link className="text-sm text-indigo-600 underline" to={signInPath}>Sign in with your new password</Link>
      ) : (
        <>
          {validToken && (
            <form onSubmit={submit} className="space-y-4">
              <label className="block text-sm">New password
                <input className={field} type="password" autoComplete="new-password" required minLength={8}
                  maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} />
              </label>
              <label className="block text-sm">Confirm new password
                <input className={field} type="password" autoComplete="new-password" required minLength={8}
                  maxLength={256} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
              </label>
              <Button type="submit" disabled={loading}>Reset password</Button>
            </form>
          )}
          {(error || !validToken) && <p role="alert" className="text-sm text-rose-700">{error || "This reset link is invalid."}</p>}
          <Link className="block text-sm text-indigo-600 underline" to="/login?recover=1">Request a new link</Link>
        </>
      )}
    </main>
  );
}
