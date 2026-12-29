"use client";

import Link from "next/link";
import { FormEvent, use, useEffect, useState } from "react";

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

type HistoryEntry = { id: string; date: string; title: string; detail: string };
type DocumentEntry = { id: string; date: string; name: string; category: string; notes: string };
type TrainingEntry = { id: string; date: string; name: string; provider: string; status: string };

const STORAGE_KEY = "cesicake-portal-employee-drafts";
const recordKey = (id: string, section: string) => `cesicake-portal-record-${section}-${id}`;

function readEntries<T>(key: string): T[] {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) as T[] : [];
  } catch {
    return [];
  }
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function displayDate(value: string) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-DO", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${value}T00:00:00Z`));
}

export default function EmployeeRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [employee, setEmployee] = useState<EmployeeDraft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [documents, setDocuments] = useState<DocumentEntry[]>([]);
  const [trainings, setTrainings] = useState<TrainingEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [documentOpen, setDocumentOpen] = useState(false);
  const [trainingOpen, setTrainingOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);\n  const [carnetOpen, setCarnetOpen] = useState(false);
  const [editForm, setEditForm] = useState({ firstName: "", lastName: "", department: "", position: "", supervisor: "", hireDate: "", employmentType: "indefinido", status: "Activo" });
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const drafts: EmployeeDraft[] = stored ? JSON.parse(stored) : [];
      const found = drafts.find((item) => String(item.id) === id) ?? null;
      setEmployee(found);
      if (found) setEditForm({ firstName: found.firstName, lastName: found.lastName, department: found.department, position: found.position, supervisor: found.supervisor, hireDate: found.hireDate, employmentType: found.employmentType, status: found.status });
      setHistory(readEntries<HistoryEntry>(recordKey(id, "history")));
      setDocuments(readEntries<DocumentEntry>(recordKey(id, "documents")));
      setTrainings(readEntries<TrainingEntry>(recordKey(id, "trainings")));
    } catch {
      setEmployee(null);
    } finally {
      setLoaded(true);
    }
  }, [id]);

  function saveList<T>(section: string, entries: T[], setter: (value: T[]) => void) {
    setter(entries);
    try {
      localStorage.setItem(recordKey(id, section), JSON.stringify(entries));
    } catch {
      window.alert("No se pudo guardar en este navegador. Comprueba el espacio disponible.");
    }
  }

  function saveEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!employee) return;
    const firstName = editForm.firstName.trim();
    const lastName = editForm.lastName.trim();
    if (!firstName || !lastName || !editForm.hireDate) {
      setNotice("Nombre, apellidos y fecha de ingreso son obligatorios.");
      return;
    }
    const today = new Date();
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (editForm.hireDate > localToday) {
      setNotice("La fecha de ingreso no puede ser futura.");
      return;
    }
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const drafts: EmployeeDraft[] = stored ? JSON.parse(stored) : [];
      const updated = drafts.map((item) => String(item.id) === id ? { ...item, ...editForm, firstName, lastName } : item);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setEmployee(updated.find((item) => String(item.id) === id) ?? null);
      setNotice("Datos laborales actualizados en esta vista de prueba.");
      setEditOpen(false);
    } catch {
      setNotice("No se pudieron guardar los cambios en este navegador.");
    }
  }

  function addHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const entry = {
      id: makeId(),
      date: String(form.get("date") || ""),
      title: String(form.get("title") || "").trim(),
      detail: String(form.get("detail") || "").trim(),
    };
    if (!entry.date || !entry.title) return;
    saveList("history", [entry, ...history], setHistory);
    event.currentTarget.reset();
    setHistoryOpen(false);
  }

  function addDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const entry = {
      id: makeId(),
      date: String(form.get("date") || ""),
      name: String(form.get("name") || "").trim(),
      category: String(form.get("category") || ""),
      notes: String(form.get("notes") || "").trim(),
    };
    if (!entry.date || !entry.name || !entry.category) return;
    saveList("documents", [entry, ...documents], setDocuments);
    event.currentTarget.reset();
    setDocumentOpen(false);
  }

  function addTraining(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const entry = {
      id: makeId(),
      date: String(form.get("date") || ""),
      name: String(form.get("name") || "").trim(),
      provider: String(form.get("provider") || "").trim(),
      status: String(form.get("status") || "completed"),
    };
    if (!entry.date || !entry.name) return;
    saveList("trainings", [entry, ...trainings], setTrainings);
    event.currentTarget.reset();
    setTrainingOpen(false);
  }

  const employmentTypeLabels: Record<string, string> = {
    indefinite: "Indefinido",
    fixed_term: "Plazo fijo",
    temporary: "Temporal",
    internship: "Pasantía",
    other: "Otro",
    indefinido: "Indefinido",
    fijo: "Plazo fijo",
    temporal: "Temporal",
    pasantia: "Pasantía",
    otro: "Otro",
  };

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

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/gestion-personal" className="back-link">← Volver al directorio</Link>
          <div className="eyebrow">EXPEDIENTE ADMINISTRATIVO · VISTA DE PRUEBA</div>
          <h1 className="page-title">{employee.firstName} {employee.lastName}</h1>
          <p className="page-description">Código provisional: {employee.code}</p>
        </div>
        <div className="record-header-actions"><span className="date-pill">{employee.status}</span><button type="button" className="secondary-button" onClick={() => { setEditOpen((value) => !value); setNotice(""); }}>{editOpen ? "Cancelar edición" : "Editar expediente"}</button></div>
      </header>

      {notice && <div className="draft-notice" role="status">{notice}</div>}
      <section className="carnet-toolbar">
        <div><strong>Carnet digital</strong><p>Vista previa de identificación interna. No es una credencial oficial.</p></div>
        <button type="button" className="secondary-button" onClick={() => setCarnetOpen((value) => !value)}>{carnetOpen ? "Ocultar carnet" : "Ver carnet"}</button>
      </section>
      {carnetOpen && <section className="employee-carnet" aria-label="Vista previa del carnet digital">
        <div className="employee-carnet-brand"><span className="carnet-mark">CC</span><div><strong>CESI CAKE</strong><small>PORTAL DEL COLABORADOR</small></div><span className="carnet-label">DEMO</span></div>
        <div className="employee-carnet-body">
          <div className="carnet-avatar" aria-hidden="true">{employee.firstName.charAt(0).toUpperCase()}{employee.lastName.charAt(0).toUpperCase()}</div>
          <div className="carnet-identity"><strong>{employee.firstName} {employee.lastName}</strong><span>{employee.position || "Puesto no asignado"}</span><span>{employee.department || "Departamento no asignado"}</span></div>
        </div>
        <div className="employee-carnet-footer"><div><small>CÓDIGO DE EMPLEADO</small><strong>{employee.code}</strong></div><span className={employee.status === "Activo" ? "carnet-status-active" : "carnet-status"}>{employee.status}</span></div>
        <p className="carnet-disclaimer">Identificación de demostración · Sujeta a validación administrativa</p>
        <button type="button" className="primary-button carnet-print-button" onClick={() => window.print()}>Imprimir carnet</button>
      </section>}
      {editOpen && <form className="panel record-edit-form" onSubmit={saveEmployee}>
        <div className="record-section-heading"><span>✎</span><div><h2>Editar información laboral</h2><p>Actualiza los datos administrativos de este registro de prueba.</p></div></div>
        <div className="record-edit-grid">
          <label>Nombre(s) *<input required value={editForm.firstName} onChange={(event) => setEditForm({ ...editForm, firstName: event.target.value })} /></label>
          <label>Apellidos *<input required value={editForm.lastName} onChange={(event) => setEditForm({ ...editForm, lastName: event.target.value })} /></label>
          <label>Departamento<input value={editForm.department} onChange={(event) => setEditForm({ ...editForm, department: event.target.value })} /></label>
          <label>Puesto<input value={editForm.position} onChange={(event) => setEditForm({ ...editForm, position: event.target.value })} /></label>
          <label>Supervisor<input value={editForm.supervisor} onChange={(event) => setEditForm({ ...editForm, supervisor: event.target.value })} /></label>
          <label>Fecha de ingreso *<input required type="date" value={editForm.hireDate} onChange={(event) => setEditForm({ ...editForm, hireDate: event.target.value })} /></label>
          <label>Tipo de vinculación<select value={editForm.employmentType} onChange={(event) => setEditForm({ ...editForm, employmentType: event.target.value })}><option value="indefinido">Indefinido</option><option value="fijo">Plazo fijo</option><option value="temporal">Temporal</option><option value="pasantia">Pasantía</option><option value="otro">Otro</option></select></label>
          <label>Estado laboral<select value={editForm.status} onChange={(event) => setEditForm({ ...editForm, status: event.target.value })}><option>Activo</option><option>Licencia</option><option>Suspendido</option><option>Terminado</option></select></label>
        </div>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setEditOpen(false)}>Cancelar</button><button type="submit" className="primary-button">Guardar cambios</button></div>
      </form>}
      <section className="record-grid">
        <article className="panel record-card record-main">
          <div className="record-section-heading"><span>01</span><div><h2>Información laboral</h2><p>Datos básicos del vínculo de trabajo.</p></div></div>
          <div className="record-fields">
            <div><span>Nombre completo</span><strong>{employee.firstName} {employee.lastName}</strong></div>
            <div><span>Fecha de ingreso</span><strong>{employee.hireDate ? displayDate(employee.hireDate) : "No especificada"}</strong></div>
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
            <div className="record-entry-list">
              {history.length === 0 ? <p className="record-placeholder">Aún no hay movimientos registrados.</p> : history.map((item) => (
                <div className="record-entry" key={item.id}>
                  <div><strong>{item.title}</strong><time>{displayDate(item.date)}</time></div>
                  {item.detail && <p>{item.detail}</p>}
                  <button type="button" className="text-button record-delete" onClick={() => saveList("history", history.filter((entry) => entry.id !== item.id), setHistory)}>Eliminar</button>
                </div>
              ))}
            </div>
            <button type="button" className="secondary-button record-add-button" onClick={() => setHistoryOpen(!historyOpen)}>{historyOpen ? "Cancelar" : "+ Agregar movimiento"}</button>
            {historyOpen && <form className="record-form" onSubmit={addHistory}>
              <label>Fecha<input name="date" type="date" required /></label>
              <label>Movimiento<input name="title" placeholder="Ej. Cambio de puesto" maxLength={100} required /></label>
              <label>Detalle<textarea name="detail" rows={2} maxLength={400} placeholder="Describe brevemente el cambio." /></label>
              <button className="primary-button" type="submit">Guardar movimiento</button>
            </form>}
          </article>

          <article className="panel record-card">
            <div className="record-section-heading"><span>03</span><div><h2>Documentos</h2><p>Relación de contratos y soportes del expediente.</p></div></div>
            <div className="record-entry-list">
              {documents.length === 0 ? <p className="record-placeholder">Todavía no se han relacionado documentos.</p> : documents.map((item) => (
                <div className="record-entry" key={item.id}>
                  <div><strong>{item.name}</strong><time>{displayDate(item.date)} · {item.category}</time></div>
                  {item.notes && <p>{item.notes}</p>}
                  <button type="button" className="text-button record-delete" onClick={() => saveList("documents", documents.filter((entry) => entry.id !== item.id), setDocuments)}>Eliminar</button>
                </div>
              ))}
            </div>
            <button type="button" className="secondary-button record-add-button" onClick={() => setDocumentOpen(!documentOpen)}>{documentOpen ? "Cancelar" : "+ Relacionar documento"}</button>
            {documentOpen && <form className="record-form" onSubmit={addDocument}>
              <label>Nombre del documento<input name="name" placeholder="Ej. Contrato de trabajo" maxLength={120} required /></label>
              <label>Tipo<select name="category" required defaultValue=""><option value="" disabled>Seleccionar tipo</option><option>Contrato</option><option>Cédula</option><option>Certificación</option><option>Constancia</option><option>Otro</option></select></label>
              <label>Fecha<input name="date" type="date" required /></label>
              <label>Nota<input name="notes" maxLength={200} placeholder="Referencia o comentario (opcional)" /></label>
              <p className="record-form-note">Esta función registra los datos del documento; todavía no carga archivos.</p>
              <button className="primary-button" type="submit">Guardar referencia</button>
            </form>}
          </article>

          <article className="panel record-card">
            <div className="record-section-heading"><span>04</span><div><h2>Capacitaciones</h2><p>Formación recibida y constancias.</p></div></div>
            <div className="record-entry-list">
              {trainings.length === 0 ? <p className="record-placeholder">No hay capacitaciones registradas.</p> : trainings.map((item) => (
                <div className="record-entry" key={item.id}>
                  <div><strong>{item.name}</strong><time>{displayDate(item.date)}{item.provider ? ` · ${item.provider}` : ""}</time></div>
                  <span className={`training-status ${item.status === "completed" ? "training-complete" : ""}`}>{item.status === "completed" ? "Completada" : "Pendiente"}</span>
                  <button type="button" className="text-button record-delete" onClick={() => saveList("trainings", trainings.filter((entry) => entry.id !== item.id), setTrainings)}>Eliminar</button>
                </div>
              ))}
            </div>
            <button type="button" className="secondary-button record-add-button" onClick={() => setTrainingOpen(!trainingOpen)}>{trainingOpen ? "Cancelar" : "+ Agregar capacitación"}</button>
            {trainingOpen && <form className="record-form" onSubmit={addTraining}>
              <label>Nombre de la capacitación<input name="name" maxLength={120} placeholder="Ej. Manipulación de alimentos" required /></label>
              <label>Fecha<input name="date" type="date" required /></label>
              <label>Institución o facilitador<input name="provider" maxLength={120} placeholder="Opcional" /></label>
              <label>Estado<select name="status" defaultValue="completed"><option value="completed">Completada</option><option value="pending">Pendiente</option></select></label>
              <button className="primary-button" type="submit">Guardar capacitación</button>
            </form>}
          </article>
        </aside>
      </section>
      <p className="management-footnote">Datos de prueba guardados únicamente en este navegador. Los documentos son referencias, no archivos adjuntos. Esta ficha no representa un expediente oficial ni sustituye los registros de Cesi Cake Gestión.</p>
    </main>
  );
}
