"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";

type EmployeeDraft = {
  id: number;
  code: string;
  firstName: string;
  lastName: string;
  department: string;
  position: string;
  supervisor: string;
  hireDate: string;
  employmentType: string;
  status: string;
};

const STORAGE_KEY = "cesicake-portal-employee-drafts";

export default function EmployeeRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [employee, setEmployee] = useState<EmployeeDraft | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const drafts: EmployeeDraft[] = stored ? JSON.parse(stored) : [];
      setEmployee(drafts.find((item) => String(item.id) === id) ?? null);
    } catch {
      setEmployee(null);
    } finally {
      setLoaded(true);
    }
  }, [id]);

  if (!loaded) {
    return <main className="management-page"><p className="page-description">Cargando expediente…</p></main>;
  }

  if (!employee) {
    return (
      <main className="management-page">
        <Link href="/gestion-personal" className="back-link">← Volver a Gestión de Personal</Link>
        <section className="panel record-empty">
          <div className="record-empty-icon">♙</div>
          <h1 className="page-title">Expediente no disponible</h1>
          <p className="page-description">Este registro no existe en esta sesión o los datos locales fueron borrados. Los expedientes definitivos estarán disponibles cuando se conecte la base de datos.</p>
          <Link href="/gestion-personal" className="primary-button record-back-button">Volver al directorio</Link>
        </section>
      </main>
    );
  }

  const employmentTypeLabels: Record<string, string> = {
    indefinido: "Indefinido",
    fijo: "Plazo fijo",
    temporal: "Temporal",
    pasantia: "Pasantía",
    otro: "Otro"
  };

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/gestion-personal" className="back-link">← Volver al directorio</Link>
          <div className="eyebrow">EXPEDIENTE ADMINISTRATIVO · VISTA DE PRUEBA</div>
          <h1 className="page-title">{employee.firstName} {employee.lastName}</h1>
          <p className="page-description">Código provisional: {employee.code}</p>
        </div>
        <span className="date-pill">{employee.status}</span>
      </header>

      <section className="record-grid">
        <article className="panel record-card record-main">
          <div className="record-section-heading"><span>01</span><div><h2>Información laboral</h2><p>Datos básicos del vínculo de trabajo.</p></div></div>
          <div className="record-fields">
            <div><span>Nombre completo</span><strong>{employee.firstName} {employee.lastName}</strong></div>
            <div><span>Fecha de ingreso</span><strong>{employee.hireDate || "No especificada"}</strong></div>
            <div><span>Departamento</span><strong>{employee.department || "No asignado"}</strong></div>
            <div><span>Puesto</span><strong>{employee.position || "No asignado"}</strong></div>
            <div><span>Supervisor</span><strong>{employee.supervisor || "No asignado"}</strong></div>
            <div><span>Tipo de vinculación</span><strong>{employmentTypeLabels[employee.employmentType] ?? employee.employmentType}</strong></div>
            <div><span>Estado laboral</span><strong>{employee.status}</strong></div>
            <div><span>Acceso al portal</span><strong className="record-pending">No vinculado</strong></div>
          </div>
        </article>

        <aside className="record-side">
          <article className="panel record-card">
            <div className="record-section-heading"><span>02</span><div><h2>Historial laboral</h2><p>Cambios de puesto, departamento y estado.</p></div></div>
            <div className="record-placeholder">Aún no hay movimientos registrados.</div>
          </article>
          <article className="panel record-card">
            <div className="record-section-heading"><span>03</span><div><h2>Documentos</h2><p>Contratos y soportes del expediente.</p></div></div>
            <div className="record-placeholder">La carga documental estará disponible en una próxima etapa.</div>
          </article>
          <article className="panel record-card">
            <div className="record-section-heading"><span>04</span><div><h2>Capacitaciones</h2><p>Formación y constancias.</p></div></div>
            <div className="record-placeholder">No hay capacitaciones registradas.</div>
          </article>
        </aside>
      </section>
      <p className="management-footnote">Esta ficha utiliza únicamente datos de prueba guardados en este navegador. No representa un expediente oficial ni sustituye los registros de Cesi Cake Gestión.</p>
    </main>
  );
}
