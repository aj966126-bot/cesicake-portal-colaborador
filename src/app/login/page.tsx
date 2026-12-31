import { redirect } from "next/navigation";
import { getVerifiedIdentity } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: Readonly<{ searchParams: Promise<{ motivo?: string }> }>) {
  const identity = await getVerifiedIdentity();
  if (identity.status === "authenticated") redirect("/acceso");

  const { motivo } = await searchParams;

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
          <div className="eyebrow">BIENVENIDO</div>
          <h1>Inicia sesión</h1>
          <p>Accede a tu espacio de trabajo en Cesi Cake.</p>
        </div>
        {motivo === "sesion" && identity.status !== "unconfigured" && (
          <p className="login-message" role="status">No hay una sesión válida. Inicia sesión nuevamente.</p>
        )}
        <LoginForm configured={identity.status !== "unconfigured"} />
      </section>
      <div className="login-footer">CESI CAKE · PORTAL DEL COLABORADOR</div>
    </main>
  );
}
