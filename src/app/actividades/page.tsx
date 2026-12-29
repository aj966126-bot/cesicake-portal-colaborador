"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type Activity = {
  id: string;
  title: string;
  category: string;
  date: string;
  time: string;
  location: string;
  audience: string;
  description: string;
};

const STORAGE_KEY = "cesicake-portal-activities";
const CATEGORIES = ["Reunión", "Celebración", "Integración", "Actividad formativa", "Actividad especial", "Otro"];
const AUDIENCES = ["Todo el personal", "Administración y Gerencia", "Supervisores", "Producción", "Servicio al cliente"];

function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function formatDate(value: string) {
  if (!value) return "Sin fecha";
  return new Intl.DateTimeFormat("es-DO", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function localTime() {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(new Date());
}

function isPast(date: string, time: string) {
  const today = localDate();
  if (date < today) return true;
  if (date > today || !time) return false;
  return time <= localTime();
}

export default function ActividadesPage() {
  const [items, setItems] = useState<Activity[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [date, setDate] = useState(localDate());
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [description, setDescription] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      setItems(Array.isArray(parsed) ? parsed : []);
    } catch {
      setNotice("No se pudieron leer las actividades guardadas en este navegador.");
    } finally {
      setLoaded(true);
    }
  }, []);

  const upcoming = items.filter((item) => !isPast(item.date, item.time)).length;
  const completed = items.length - upcoming;

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return items.filter((item) => {
      const statusMatches = filter === "all" || (filter === "upcoming" ? !isPast(item.date, item.time) : isPast(item.date, item.time));
      const text = `${item.title} ${item.category} ${item.location} ${item.audience} ${item.description}`.toLocaleLowerCase("es");
      return statusMatches && text.includes(term);
    }).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }, [items, query, filter]);

  function persist(next: Activity[], message: string) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setItems(next);
      setNotice(message);
    } catch {
      setNotice("No fue posible guardar los cambios en este navegador.");
    }
  }

  function resetForm() {
    setTitle("");
    setCategory(CATEGORIES[0]);
    setDate(localDate());
    setTime("");
    setLocation("");
    setAudience(AUDIENCES[0]);
    setDescription("");
    setEditingId(null);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !date || !description.trim()) {
      setNotice("Completa el título, la fecha y la descripción.");
      return;
    }

    const activity: Activity = {
      id: editingId || `actividad-${Date.now()}`,
      title: title.trim(),
      category,
      date,
      time,
      location: location.trim(),
      audience,
      description: description.trim()
    };
    const next = editingId ? items.map((item) => item.id === editingId ? activity : item) : [activity, ...items];
    persist(next, editingId ? "La actividad se actualizó en este navegador." : "La actividad se guardó en este navegador.");
    resetForm();
  }

  function edit(item: Activity) {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setDate(item.date);
    setTime(item.time);
    setLocation(item.location);
    setAudience(item.audience);
    setDescription(item.description);
    setNotice("Estás editando una actividad existente.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function remove(id: string) {
    if (!window.confirm("¿Deseas eliminar esta actividad de la demostración?")) return;
    persist(items.filter((item) => item.id !== id), "La actividad se eliminó de este navegador.");
    if (editingId === id) resetForm();
  }

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">CULTURA Y VIDA INSTITUCIONAL · VISTA DE PRUEBA</div>
          <h1 className="page-title">Actividades</h1>
          <p className="page-description">Organiza reuniones, celebraciones y actividades internas del equipo.</p>
        </div>
        <span className="date-pill">Datos locales de demostración</span>
      </header>

      <div className="activity-summary-grid">
        <article className="panel activity-summary"><span>Actividades registradas</span><strong>{loaded ? items.length : "—"}</strong></article>
        <article className="panel activity-summary"><span>Próximas</span><strong>{loaded ? upcoming : "—"}</strong></article>
        <article className="panel activity-summary"><span>Realizadas</span><strong>{loaded ? completed : "—"}</strong></article>
      </div>

      <div className="activity-module-layout">
        <section className="panel activity-compose">
          <div className="record-section-heading">
            <span>{editingId ? "✎" : "+"}</span>
            <div><h2>{editingId ? "Editar actividad" : "Programar actividad"}</h2><p>Registra los detalles para mantener informado al equipo.</p></div>
          </div>
          <form className="announcement-form" onSubmit={save}>
            <label>Nombre de la actividad
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="Ej. Reunión mensual del equipo" required />
            </label>
            <label>Tipo de actividad
              <select value={category} onChange={(event) => setCategory(event.target.value)}>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <div className="activity-form-row">
              <label>Fecha
                <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
              </label>
              <label>Hora (opcional)
                <input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
              </label>
            </div>
            <label>Lugar (opcional)
              <input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={120} placeholder="Ej. Área de reuniones" />
            </label>
            <label>Dirigida a
              <select value={audience} onChange={(event) => setAudience(event.target.value)}>{AUDIENCES.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <label>Descripción
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} maxLength={1500} placeholder="Incluye el propósito y cualquier detalle importante…" required />
            </label>
            <div className="announcement-form-footer">
              <span>{description.length}/1500 caracteres</span>
              <button className="primary-button" type="submit" disabled={!loaded}>{editingId ? "Guardar cambios" : "Guardar actividad"}</button>
            </div>
            {editingId && <button className="secondary-button activity-cancel" type="button" onClick={resetForm}>Cancelar edición</button>}
          </form>
          {notice && <p className="announcement-notice" role="status">{notice}</p>}
        </section>

        <section className="panel activity-list-panel">
          <div className="announcement-list-heading">
            <div><h2>Agenda de actividades</h2><p>{loaded ? `${items.length} actividad(es) registrada(s)` : "Cargando…"}</p></div>
            <input aria-label="Buscar actividades" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar…" />
          </div>
          <div className="training-filters" aria-label="Filtrar actividades">
            <button type="button" className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>Todas ({items.length})</button>
            <button type="button" className={filter === "upcoming" ? "active" : ""} onClick={() => setFilter("upcoming")}>Próximas ({upcoming})</button>
            <button type="button" className={filter === "past" ? "active" : ""} onClick={() => setFilter("past")}>Realizadas ({completed})</button>
          </div>
          {!loaded ? <p className="record-placeholder">Cargando actividades…</p> : filtered.length === 0 ? (
            <div className="training-empty"><strong>{items.length === 0 ? "Todavía no hay actividades programadas." : "No se encontraron actividades."}</strong><p>{items.length === 0 ? "Cuando registres una actividad, aparecerá en esta agenda." : "Prueba con otro término o cambia el filtro."}</p></div>
          ) : (
            <div className="activity-list-cards">
              {filtered.map((item) => <article className="activity-event-card" key={item.id}>
                <div className="activity-event-top"><span className="announcement-category">{item.category}</span><span className={isPast(item.date, item.time) ? "activity-state activity-state-past" : "activity-state"}>{isPast(item.date, item.time) ? "Realizada" : "Próxima"}</span></div>
                <h3>{item.title}</h3>
                <div className="activity-event-meta"><span>{formatDate(item.date)}{item.time ? ` · ${item.time}` : ""}</span>{item.location && <span>{item.location}</span>}</div>
                <p>{item.description}</p>
                <div className="activity-event-audience">Dirigida a: {item.audience}</div>
                <div className="announcement-card-footer"><button type="button" className="text-button" onClick={() => edit(item)}>Editar</button><button type="button" className="text-button announcement-delete" onClick={() => remove(item.id)}>Eliminar</button></div>
              </article>)}
            </div>
          )}
        </section>
      </div>
      <p className="management-footnote">Las actividades se almacenan en localStorage de este navegador. No se envían invitaciones, recordatorios ni notificaciones y no se sincronizan con otros usuarios.</p>
    </main>
  );
}
