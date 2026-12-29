const stats = [
  { label: "Personal activo", value: "—", note: "Expedientes registrados", icon: "♙" },
  { label: "Departamentos", value: "—", note: "Áreas de la organización", icon: "▦" },
  { label: "Capacitaciones", value: "—", note: "Actividades disponibles", icon: "▤" },
  { label: "Comunicados", value: "—", note: "Información interna", icon: "◉" }
];

const shortcuts = [
  { title: "Gestión de Personal", detail: "Empleados y expedientes", icon: "♙", href: "/gestion-personal" },
  { title: "Departamentos y puestos", detail: "Estructura organizacional", icon: "▦", href: "/organizacion" },
  { title: "Organigrama", detail: "Jerarquía del equipo", icon: "⌘", href: "/organigrama" },
  { title: "Capacitaciones", detail: "Formación del personal", icon: "▤", href: "/capacitaciones" },
  { title: "Comunicados", detail: "Avisos e información interna", icon: "◉", href: "/comunicados" },
  { title: "Documentos institucionales", detail: "Políticas, procedimientos y recursos", icon: "▤", href: "/documentos" },
  { title: "Carnets digitales", detail: "Disponibles desde cada expediente", icon: "▣", href: "/gestion-personal" }
];

export default function HomePage() {
  return (
    <div className="portal-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">CC</div>
          <div>
            <div className="brand-name">Cesi Cake</div>
            <div className="brand-sub">Portal del colaborador</div>
          </div>
        </div>

        <nav>
          <div className="nav-label">ESPACIO DE TRABAJO</div>
          <div className="nav-list">
            <a className="nav-link active" href="#"><span className="nav-icon">⌂</span>Resumen</a>
            <a className="nav-link" href="/gestion-personal"><span className="nav-icon">♙</span>Gestión de personal</a>
            <a className="nav-link" href="#organizacion"><span className="nav-icon">▦</span>Organización</a>
            <a className="nav-link" href="#capacitaciones"><span className="nav-icon">▤</span>Capacitaciones</a>
            <a className="nav-link" href="/comunicados"><span className="nav-icon">◉</span>Comunicados</a>
            <a className="nav-link" href="/documentos"><span className="nav-icon">▤</span>Documentos</a>
          </div>
        </nav>

        <div className="sidebar-bottom">
          <strong>Un equipo, un mismo propósito.</strong>
          <span>Un espacio para conectar, crecer y mantenernos informados.</span>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Cesi Cake <span> / </span> <strong>Resumen</strong></div>
          <div className="user-chip"><div className="avatar">CC</div><span>Portal institucional</span><a className="panel-link" href="/login">Ingresar</a></div>
        </header>

        <section className="content">
          <div className="welcome-row">
            <div>
              <div className="eyebrow">PORTAL INSTITUCIONAL</div>
              <h1 className="page-title">Gestión del equipo Cesi Cake</h1>
              <p className="page-description">Administra la información del personal y mantente conectado con la organización.</p>
            </div>
            <div className="date-pill">Sistema en configuración inicial</div>
          </div>

          <div className="stats-grid">
            {stats.map((stat) => (
              <article className="stat-card" key={stat.label}>
                <div className="stat-top"><span>{stat.label}</span><div className="stat-icon">{stat.icon}</div></div>
                <div className="stat-number">{stat.value}</div>
                <div className="stat-note">{stat.note}</div>
              </article>
            ))}
          </div>

          <div className="dashboard-grid">
            <section className="panel">
              <div className="panel-heading"><h2>Accesos principales</h2><span className="panel-link">MÓDULOS DEL PORTAL</span></div>
              <div className="quick-grid">
                {shortcuts.map((item) => (
                  <a className="quick-item" href={item.href ?? "#"} key={item.title}>
                    <div className="quick-symbol">{item.icon}</div>
                    <div><strong>{item.title}</strong><span>{item.detail}</span></div>
                  </a>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel-heading"><h2>Actividad reciente</h2><span className="panel-link">ACTUALIZACIONES</span></div>
              <div className="activity-list">
                <div className="activity"><div className="activity-dot" /><div><strong>Portal en preparación</strong><span>Estamos habilitando el espacio institucional del equipo.</span></div></div>
                <div className="activity"><div className="activity-dot" /><div><strong>Gestión de personal</strong><span>Será el módulo central para los expedientes y la estructura organizacional.</span></div></div>
                <div className="activity"><div className="activity-dot" /><div><strong>Acceso seguro</strong><span>El ingreso estará vinculado a las cuentas autorizadas del personal.</span></div></div>
              </div>
              <div className="empty-note">Los movimientos aparecerán aquí cuando el sistema esté conectado.</div>
            </section>
          </div>
          <div className="footer">CESI CAKE · PORTAL DEL COLABORADOR</div>
        </section>
      </main>
    </div>
  );
}
