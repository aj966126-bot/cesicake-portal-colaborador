import Link from "next/link";

export default function LoginPage() {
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
        <form className="login-form">
          <label htmlFor="employee-code">Código de empleado</label>
          <input id="employee-code" name="employeeCode" placeholder="Ej. CC-2027-001" autoComplete="username" required />
          <label htmlFor="password">Contraseña</label>
          <input id="password" name="password" type="password" placeholder="Introduce tu contraseña" autoComplete="current-password" required />
          <button type="button" disabled>Ingresar</button>
          <p className="login-hint">El acceso se habilitará cuando Gerencia registre tu expediente y active tu cuenta.</p>
        </form>
        <Link className="back-link" href="/">Volver al portal</Link>
      </section>
      <div className="login-footer">CESI CAKE · PORTAL DEL COLABORADOR</div>
    </main>
  );
}
