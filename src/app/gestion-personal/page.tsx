import Link from "next/link";

const sections = [
  { title: "Empleados", detail: "Expedientes y datos laborales", icon: "♙", count: "—" },
  { title: "Departamentos", detail: "Áreas de trabajo", icon: "▦", count: "—" },
  { title: "Puestos", detail: "Cargos y responsabilidades", icon: "▤", count: "—" },
  { title: "Organigrama", detail: "Relaciones de supervisión", icon: "⌘", count: "—" }
];

export default function GestionPersonalPage() {
  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">ADMINISTRACIÓN DEL TALENTO</div>
          <h1 className="page-title">Gestión de Personal</h1>
          <p className="page-description">Administra los expedientes, la estructura y los accesos del equipo Cesi Cake.</p>
        </div>
        <span className="date-pill">Módulo inicial</span>
      </header>

      <section className="management-stats">
        {sections.map((section) => (
          <article className="management-card" key={section.title}>
            <div className="stat-top"><span>{section.title}</span><div className="stat-icon">{section.icon}</div></div>
            <div className="stat-number">{section.count}</div>
            <div className="stat-note">{section.detail}</div>
          </article>
        ))}
      </section>

      <section className="panel employee-panel">
        <div className="panel-heading">
          <div>
            <h2>Directorio de empleados</h2>
            <p className="panel-description">Listado central de los expedientes laborales registrados.</p>
          </div>
          <button className="primary-button" type="button" disabled>+ Registrar empleado</button>
        </div>
        <div className="table-wrap">
          <table className="employee-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Empleado</th>
                <th>Departamento</th>
                <th>Puesto</th>
                <th>Supervisor</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6} className="table-empty">
                  <span className="empty-icon">♙</span>
                  <strong>Aún no hay expedientes en este portal</strong>
                  <span>Los empleados se incorporarán desde este módulo y se vincularán con sus perfiles de acceso existentes.</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <p className="management-footnote">Los datos laborales y los permisos de acceso se administrarán de forma independiente a las ventas, caja e inventario de Cesi Cake Gestión.</p>
    </main>
  );
}
