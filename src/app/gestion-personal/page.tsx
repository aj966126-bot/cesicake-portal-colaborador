"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type DepartmentDraft = { id: string; name: string; active: boolean };
type PositionDraft = { id: string; departmentId: string; name: string; active: boolean };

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
const DEPARTMENTS_KEY = "cesicake-portal-departments";
const POSITIONS_KEY = "cesicake-portal-positions";

const emptyForm = {
  firstName: "",
  lastName: "",
  department: "",
  position: "",
  supervisor: "",
  hireDate: "",
  employmentType: "indefinido",
  status: "Activo"
};

const sections = [
  { title: "Empleados", detail: "Expedientes y datos laborales", icon: "♙" },
  { title: "Departamentos", detail: "Áreas de trabajo", icon: "▦" },
  { title: "Puestos", detail: "Cargos y responsabilidades", icon: "▤" },
  { title: "Organigrama", detail: "Relaciones de supervisión", icon: "⌘" }
];

export default function GestionPersonalPage() {
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<EmployeeDraft[]>([]);
  const [departments, setDepartments] = useState<DepartmentDraft[]>([]);
  const [positions, setPositions] = useState<PositionDraft[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState("");

  const filteredDrafts = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return drafts;
    return drafts.filter((employee) =>
      [employee.code, employee.firstName, employee.lastName, employee.department, employee.position]
        .join(" ").toLocaleLowerCase().includes(term)
    );
  }, [drafts, query]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setDrafts(JSON.parse(stored) as EmployeeDraft[]);
      const savedDepartments = localStorage.getItem(DEPARTMENTS_KEY);
      const savedPositions = localStorage.getItem(POSITIONS_KEY);
      if (savedDepartments) setDepartments(JSON.parse(savedDepartments) as DepartmentDraft[]);
      if (savedPositions) setPositions(JSON.parse(savedPositions) as PositionDraft[]);
    } catch {
      setDrafts([]);
    }
  }, []);

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function addDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    if (!firstName || !lastName) {
      setNotice("Indica el nombre y los apellidos del empleado.");
      return;
    }
    const today = new Date();
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (form.hireDate > localToday) {
      setNotice("La fecha de ingreso no puede ser futura.");
      return;
    }
    const highestCode = drafts.reduce((highest, item) => {
      const match = item.code.match(/^BORRADOR-(\d+)$/);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0);
    const selectedSupervisor = drafts.find((item) => String(item.id) === form.supervisor);
    const employee: EmployeeDraft = {
      id: Date.now(),
      code: `BORRADOR-${String(highestCode + 1).padStart(3, "0")}`,
      ...form,
      firstName,
      lastName,
      department: departments.find((item) => item.id === form.department)?.name ?? "",
      position: positions.find((item) => item.id === form.position)?.name ?? "",
      supervisor: selectedSupervisor ? `${selectedSupervisor.firstName} ${selectedSupervisor.lastName}` : ""
    };
    const updated = [employee, ...drafts];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setDrafts(updated);
    setForm(emptyForm);
    setShowForm(false);
    setNotice("Registro agregado únicamente a esta vista de prueba. Todavía no se ha guardado en una base de datos.");
  }

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">ADMINISTRACIÓN DEL TALENTO</div>
          <h1 className="page-title">Gestión de Personal</h1>
          <p className="page-description">Administra los expedientes, la estructura y los accesos del equipo Cesi Cake.</p>
        </div>
        <span className="date-pill">Construcción inicial</span>
      </header>

      <section className="management-stats">
        {sections.map((section, index) => (
          <article className="management-card" key={section.title}>
            <div className="stat-top"><span>{section.title}</span><div className="stat-icon">{section.icon}</div></div>
            <div className="stat-number">{index === 0 ? drafts.length : "—"}</div>
            <div className="stat-note">{section.detail}</div>
          </article>
        ))}
      </section>

      <section className="panel employee-panel">
        <div className="panel-heading">
          <div>
            <h2>Directorio de empleados</h2>
            <p className="panel-description">Expedientes administrativos y su futura vinculación con el acceso al portal.</p>
          </div>
          <button className="primary-button" type="button" onClick={() => { setShowForm((value) => !value); setNotice(""); }}>
            {showForm ? "Cerrar formulario" : "+ Registrar empleado"}
          </button>
        </div>

        {notice && <div className="draft-notice" role="status">{notice}</div>}

        {showForm && (
          <form className="employee-form" onSubmit={addDraft}>
            <div className="form-intro">
              <div>
                <h3>Nuevo expediente</h3>
                <p>Completa los datos administrativos básicos. Los campos marcados con * son obligatorios.</p>
              </div>
              <span className="draft-label">Modo demostración</span>
            </div>
            <div className="form-grid">
              <label>Nombre(s) *<input required value={form.firstName} onChange={(event) => updateField("firstName", event.target.value)} placeholder="Nombre del empleado" /></label>
              <label>Apellidos *<input required value={form.lastName} onChange={(event) => updateField("lastName", event.target.value)} placeholder="Apellidos" /></label>
              <label>Departamento
                <select value={form.department} onChange={(event) => { updateField("department", event.target.value); updateField("position", ""); }}>
                  <option value="">Sin asignar</option>
                  {departments.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label>Puesto
                <select value={form.position} onChange={(event) => updateField("position", event.target.value)} disabled={!form.department || !positions.some((item) => item.active && item.departmentId === form.department)}>
                  <option value="">Sin asignar</option>
                  {positions.filter((item) => item.active && item.departmentId === form.department).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label>Supervisor
                <select value={form.supervisor} onChange={(event) => updateField("supervisor", event.target.value)}>
                  <option value="">Sin asignar</option>
                  {drafts.filter((item) => item.status === "Activo").map((item) => <option key={item.id} value={String(item.id)}>{item.firstName} {item.lastName} · {item.code}</option>)}
                </select>
              </label>
              <label>Fecha de ingreso *<input required type="date" value={form.hireDate} onChange={(event) => updateField("hireDate", event.target.value)} /></label>
              <label>Tipo de vinculación
                <select value={form.employmentType} onChange={(event) => updateField("employmentType", event.target.value)}>
                  <option value="indefinido">Indefinido</option>
                  <option value="fijo">Plazo fijo</option>
                  <option value="temporal">Temporal</option>
                  <option value="pasantia">Pasantía</option>
                  <option value="otro">Otro</option>
                </select>
              </label>
              <label>Estado laboral
                <select value={form.status} onChange={(event) => updateField("status", event.target.value)}>
                  <option>Activo</option>
                  <option>Licencia</option>
                  <option>Suspendido</option>
                  <option>Terminado</option>
                </select>
              </label>
            </div>
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={() => { setShowForm(false); setForm(emptyForm); }}>Cancelar</button>
              <button className="primary-button" type="submit">Agregar a vista de prueba</button>
            </div>
          </form>
        )}

        <div className="directory-toolbar">
          <div>
            <strong>{drafts.length} {drafts.length === 1 ? "registro de prueba" : "registros de prueba"}</strong>
            <span>Los registros de esta sesión no son permanentes.</span>
          </div>
          <input aria-label="Buscar empleados" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, código o puesto..." />
        </div>
        <div className="table-wrap">
          <table className="employee-table">
            <thead>
              <tr>
                <th>Código provisional</th>
                <th>Empleado</th>
                <th>Departamento</th>
                <th>Puesto</th>
                <th>Supervisor</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filteredDrafts.length > 0 ? filteredDrafts.map((employee) => (
                <tr key={employee.id}>
                  <td><Link href={`/gestion-personal/${employee.id}`} className="provisional-code record-link">{employee.code}</Link></td>
                  <td><strong>{employee.firstName} {employee.lastName}</strong></td>
                  <td>{employee.department || "—"}</td>
                  <td>{employee.position || "—"}</td>
                  <td>{employee.supervisor || "—"}</td>
                  <td><span className="status-pill">{employee.status}</span></td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} className="table-empty">
                    <span className="empty-icon">♙</span>
                    <strong>{drafts.length ? "No hay coincidencias" : "Aún no hay expedientes en esta vista"}</strong>
                    <span>{drafts.length ? "Prueba con otro nombre, código o puesto." : "Puedes probar el formulario; los registros serán temporales y no se guardarán en el sistema."}</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      <p className="management-footnote">Los datos laborales y los permisos de acceso se administrarán de forma independiente a las ventas, caja e inventario de Cesi Cake Gestión. Los códigos definitivos y el guardado persistente se implementarán al conectar la base de datos.</p>
    </main>
  );
}
