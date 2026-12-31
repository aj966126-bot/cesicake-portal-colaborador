"use client";

import { useActionState } from "react";
import { signIn } from "@/lib/auth/actions";

export function LoginForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(signIn, { error: "" });

  return (
    <form className="login-form" action={action} aria-busy={pending}>
      <label htmlFor="email">Correo electrónico</label>
      <input id="email" name="email" type="email" placeholder="correo@ejemplo.com" autoComplete="username" maxLength={254} required disabled={!configured || pending} />
      <label htmlFor="password">Contraseña</label>
      <input id="password" name="password" type="password" placeholder="Introduce tu contraseña" autoComplete="current-password" maxLength={1024} required disabled={!configured || pending} />
      <button type="submit" disabled={!configured || pending}>{pending ? "Ingresando…" : "Ingresar"}</button>
      {!configured && <p className="login-message" role="alert">El acceso no está configurado. Contacta con Gerencia.</p>}
      {state.error && <p className="login-message" role="alert">{state.error}</p>}
      <p className="login-hint">Utiliza tu cuenta autorizada de Cesi Cake. El acceso a los módulos requiere habilitación independiente.</p>
    </form>
  );
}
