import { redirect } from "next/navigation";
import { getVerifiedIdentity } from "@/lib/auth/session";
import { getProfileStatus } from "@/lib/auth/profile";
import { LogoutForm } from "./logout-form";

export const dynamic = "force-dynamic";

export default async function AccessPage() {
  const identity = await getVerifiedIdentity();
  if (identity.status !== "authenticated") redirect("/login?motivo=sesion");

  const status = await getProfileStatus(identity);
  const description = status === "authorization_pending"
    ? "Tu sesión está iniciada, pero tu acceso al portal aún no se ha habilitado."
    : "No pudimos validar los requisitos de acceso de tu cuenta. Contacta con Gerencia.";

  return (
    <main className="login-screen">
      <section className="login-card">
        <div className="brand login-brand">
          <div className="brand-mark">CC</div>
          <div>
            <div className="brand-name">Cesi Cake</div>
            <div className="brand-sub">Portal del colaborador</div>
          </div>
        </div>
        <div className="login-heading">
          <div className="eyebrow">ESTADO DE ACCESO</div>
          <h1>Acceso no habilitado</h1>
          <p role="status">{description}</p>
        </div>
        <LogoutForm />
      </section>
      <div className="login-footer">CESI CAKE · PORTAL DEL COLABORADOR</div>
    </main>
  );
}
