"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type EmployeeDraft = { id: number; code: string; firstName: string; lastName: string; department: string; position: string; status: string };
type Recognition = { id: string; employeeId: number; employeeName: string; employeeCode: string; category: string; title: string; reason: string; date: string };

const EMPLOYEES_KEY = "cesicake-portal-employee-drafts";
const STORAGE_KEY = "cesicake-portal-recognitions";
const CATEGORIES = ["Desempeño", "Puntualidad", "Trabajo en equipo", "Servicio al cliente", "Iniciativa", "Otro"];

function formatDate(value: string) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-DO", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

export default function ReconocimientosPage() {
  const [employees, setEmployees] = useState<EmployeeDraft[]>([]);
  const [items, setItems] = useState<Recognition[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const employeeData: unknown = JSON.parse(localStorage.getItem(EMPLOYEES_KEY) || "[]");
      const recognitionData: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      setEmployees(Array.isArray(employeeData) ? employeeData : []);
      setItems(Array.isArray(recognitionData) ? recognitionData : []);
    } catch {
      setNotice("No se pudieron leer los datos locales de demostración.");
    } finally {
      setLoaded(true);
    }
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return items.filter((item) => {
      const matchesCategory = filter === "all" || item.category === filter;
      const text = `${item.employeeName} ${item.employeeCode} ${item.title} ${item.reason} ${item.category}`.toLocaleLowerCase("es");
      return matchesCategory && text.includes(term);
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [items, query, filter]);

  function persist(next: Recognition[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setItems(next);
      setNotice("El reconocimiento se guardó en este navegador.");
    } catch {
      setNotice("No fue posible guardar el reconocimiento en este navegador.");
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const employee = employees.find((item) => String(item.id) === employeeId);
    if (!employee || !title.trim() || !reason.trim() || !date) {
      setNotice("Selecciona un empleado y completa los campos requeridos.");
      return;
    }
    const recognition: Recognition = {
      id: `reconocimiento-${Date.now()}`,
      employeeId: employee.id,
      employeeName: `${employee.firstName} ${employee.lastName}`.trim(),
      employeeCode: employee.code,
      category,
      title: title.trim(),
      reason: reason.trim(),
      date
    };
    persist([recognition, ...items]);
    setTitle("");
    setReason("");
    setCategory(CATEGORIES[0]);
  }

  function remove(id: string) {
    if (!window.confirm("¿Deseas eliminar este reconocimiento de la demostración?")) return;
    persist(items.filter((item) => item.id !== id));
  }

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">CULTURA Y DESARROLLO · VISTA DE PRUEBA</div>
          <h1 className="page-title">Reconocimientos</h1>
          <p className="page-description">Registra y consulta los reconocimientos otorgados al personal.</p>
        </div>
        <span className="date-pill">Datos locales de demostración</span>
      </header>

      <div className="recognition-summary-grid">
        <article className="panel recognition-summary"><span>Reconocimientos registrados</span><strong>{loaded ? items.length : "—"}</strong></article>
        <article className="panel recognition-summary"><span>Personas reconocidas</span><strong>{loaded ? new Set(items.map((item) => item.employeeId)).size : "—"}</strong></article>
      </div>

      <div className="recognition-layout">
        <section className="panel recognition-compose">
          <div className="record-section-heading">
            <span>★</span>
            <div><h2>Registrar reconocimiento</h2><p>Selecciona un expediente existente y documenta el motivo.</p></div>
          </div>
          <form className="announcement-form" onSubmit={save}>
            <label>Empleado
              <select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} required>
                <option value="">Seleccionar empleado…</option>
                {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName} · {employee.code}</option>)}
              </select>
            </label>
            <label>Tipo de reconocimiento
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Título
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="Ej. Actitud destacada" required />
            </label>
            <label>Motivo o descripción
              <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={5} maxLength={1200} placeholder="Describe brevemente el motivo del reconocimiento…" required />
            </label>
            <label>Fecha
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
            </label>
            <div className="announcement-form-footer">
              <span>{reason.length}/1200 caracteres</span>
              <button className="primary-button" type="submit" disabled={!loaded || employees.length === 0}>Guardar reconocimiento</button>
            </div>
          </form>
          {employees.length === 0 && loaded && <p className="announcement-notice">Primero registra un empleado en Gestión de Personal para poder asociarle un reconocimiento.</p>}
          {notice && <p className="announcement-notice" role="status">{notice}</p>}
        </section>

        <section className="panel recognition-list-panel">
          <div className="announcement-list-heading">
            <div><h2>Historial de reconocimientos</h2><p>{loaded ? `${items.length} registro(s)` : "Cargando…"}</p></div>
            <input aria-label="Buscar reconocimientos" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar…" />
          </div>
          <div className="training-filters" aria-label="Filtrar reconocimientos">
            <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>Todos</button>
            {CATEGORIES.map((item) => <button type="button" key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item}</button>)}
          </div>
          {!loaded ? <p className="record-placeholder">Cargando reconocimientos…</p> : filtered.length === 0 ? (
            <div className="training-empty"><strong>{items.length === 0 ? "Todavía no hay reconocimientos." : "No se encontraron resultados."}</strong><p>{items.length === 0 ? "Los reconocimientos registrados aparecerán en este espacio." : "Prueba con otro término o cambia el filtro."}</p></div>
          ) : (
            <div className="recognition-list">
              {filtered.map((item) => <article className="recognition-card" key={item.id}>
                <div className="recognition-card-top"><span className="announcement-category">{item.category}</span><time dateTime={item.date}>{formatDate(item.date)}</time></div>
                <h3>{item.title}</h3>
                <strong>{item.employeeName} <small>{item.employeeCode}</small></strong>
                <p>{item.reason}</p>
                <div className="announcement-card-footer"><Link href={`/gestion-personal/${item.employeeId}`} className="text-button">Ver expediente →</Link><button type="button" className="text-button announcement-delete" onClick={() => remove(item.id)}>Eliminar</button></div>
              </article>)}
            </div>
          )}
        </section>
      </div>
      <p className="management-footnote">Los reconocimientos se almacenan en localStorage de este navegador. No son registros oficiales ni se sincronizan con otros dispositivos o usuarios.</p>
    </main>
  );
}
