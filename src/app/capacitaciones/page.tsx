"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type EmployeeDraft = { id: number; code: string; firstName: string; lastName: string; department: string; position: string; status: string };
type Training = { id: string; date: string; name: string; provider: string; status: string };
type TrainingRow = Training & { employee: EmployeeDraft };

const EMPLOYEES_KEY = "cesicake-portal-employee-drafts";

function formatDate(value: string) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-DO", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

export default function TrainingPage() {
  const [rows, setRows] = useState<TrainingRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(EMPLOYEES_KEY);
      const employees: EmployeeDraft[] = stored ? JSON.parse(stored) : [];
      const entries: TrainingRow[] = [];
      for (const employee of employees) {
        const raw = localStorage.getItem(`cesicake-portal-record-trainings-${employee.id}`);
        const trainings: Training[] = raw ? JSON.parse(raw) : [];
        for (const training of trainings) entries.push({ ...training, employee });
      }
      entries.sort((a, b) => b.date.localeCompare(a.date));
      setRows(entries);
    } catch {
      setRows([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  const filtered = useMemo(() => rows.filter((row) => {
    const matchesStatus = filter === "all" || row.status === filter;
    const text = `${row.name} ${row.provider} ${row.employee.firstName} ${row.employee.lastName} ${row.employee.code}`.toLocaleLowerCase("es");
    return matchesStatus && text.includes(query.trim().toLocaleLowerCase("es"));
  }), [rows, filter, query]);

  const completed = rows.filter((row) => row.status === "completed").length;
  const pending = rows.length - completed;

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">DESARROLLO DEL PERSONAL · VISTA DE PRUEBA</div>
          <h1 className="page-title">Capacitaciones</h1>
          <p className="page-description">Consulta la formación registrada en los expedientes del personal.</p>
        </div>
        <span className="date-pill">Datos locales de demostración</span>
      </header>

      <div className="training-summary-grid">
        <article className="panel training-summary"><span>Capacitaciones registradas</span><strong>{loaded ? rows.length : "—"}</strong></article>
        <article className="panel training-summary"><span>Completadas</span><strong>{loaded ? completed : "—"}</strong></article>
        <article className="panel training-summary"><span>Pendientes</span><strong>{loaded ? pending : "—"}</strong></article>
      </div>

      <section className="panel training-directory">
        <div className="training-directory-head">
          <div><h2>Registro de formación</h2><p>Los registros se agregan desde el expediente de cada empleado.</p></div>
          <input aria-label="Buscar capacitación o empleado" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar capacitación o empleado…" />
        </div>
        <div className="training-filters" aria-label="Filtrar capacitaciones">
          <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>Todas ({rows.length})</button>
          <button type="button" className={filter === "completed" ? "active" : ""} onClick={() => setFilter("completed")}>Completadas ({completed})</button>
          <button type="button" className={filter === "pending" ? "active" : ""} onClick={() => setFilter("pending")}>Pendientes ({pending})</button>
        </div>
        {!loaded ? <p className="record-placeholder">Cargando registros…</p> : filtered.length === 0 ? (
          <div className="training-empty"><strong>{rows.length === 0 ? "Todavía no hay capacitaciones registradas." : "No hay resultados para esta búsqueda."}</strong><p>{rows.length === 0 ? "Agrega una capacitación desde el expediente de un empleado para verla en este listado." : "Prueba con otro nombre o cambia el filtro."}</p><Link href="/gestion-personal" className="secondary-button">Ir a Gestión de Personal</Link></div>
        ) : (
          <div className="training-table-wrap"><table className="training-table">
            <thead><tr><th>Capacitación</th><th>Empleado</th><th>Fecha</th><th>Estado</th><th></th></tr></thead>
            <tbody>{filtered.map((row) => <tr key={row.id}>
              <td><strong>{row.name}</strong><span>{row.provider || "Institución no especificada"}</span></td>
              <td><strong>{row.employee.firstName} {row.employee.lastName}</strong><span>{row.employee.code}</span></td>
              <td>{formatDate(row.date)}</td>
              <td><span className={row.status === "completed" ? "training-status training-complete" : "training-status"}>{row.status === "completed" ? "Completada" : "Pendiente"}</span></td>
              <td><Link href={`/gestion-personal/${row.employee.id}`} className="text-button">Ver expediente →</Link></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
      <p className="management-footnote">Este listado consulta únicamente los datos de demostración guardados en este navegador. No representa un registro oficial ni sincronizado.</p>
    </main>
  );
}
