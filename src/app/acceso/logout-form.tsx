"use client";

import { useActionState } from "react";
import { signOut } from "@/lib/auth/actions";

export function LogoutForm() {
  const [state, action, pending] = useActionState(signOut, { error: "" });

  return (
    <form className="login-form" action={action} aria-busy={pending}>
      <button type="submit" disabled={pending}>{pending ? "Cerrando sesión…" : "Cerrar sesión"}</button>
      {state.error && <p className="login-message" role="alert">{state.error}</p>}
    </form>
  );
}
