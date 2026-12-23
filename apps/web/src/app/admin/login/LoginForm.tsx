"use client";

import { useActionState } from "react";
import { signIn } from "../actions";

export function LoginForm() {
  const [state, act, busy] = useActionState(signIn, {});
  return (
    <form action={act} className="mt-5 grid gap-2">
      <label htmlFor="key" className="font-semibold">
        Your admin key
      </label>
      <input id="key" name="key" type="password" required autoComplete="current-password" aria-invalid={Boolean(state.error)} aria-describedby={state.error ? "key-error" : undefined} className="field" />
      {state.error && (
        <p id="key-error" role="alert" className="font-semibold text-danger">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn btn-main mt-3" disabled={busy}>
        {busy ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
