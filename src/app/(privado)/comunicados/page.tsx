"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type Announcement = {
  id: string;
  title: string;
  category: string;
  message: string;
  createdAt: string;
};

const STORAGE_KEY = "cesicake-portal-announcements";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-DO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

export default function ComunicadosPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = stored ? JSON.parse(stored) : [];
      setItems(Array.isArray(parsed) ? parsed : []);
    } catch {
      setItems([]);
      setNotice("No se pudieron leer los comunicados guardados en este navegador.");
    } finally {
      setLoaded(true);
    }
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return items.filter((item) =>
      `${item.title} ${item.category} ${item.message}`.toLocaleLowerCase("es").includes(term)
    );
  }, [items, query]);

  function persist(next: Announcement[]) {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setNotice("Los cambios se guardaron en este navegador.");
    } catch {
      setNotice("No fue posible guardar los cambios en este navegador.");
    }
  }

  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();
    if (!cleanTitle || !cleanMessage) {
      setNotice("Completa el título y el contenido antes de publicar.");
      return;
    }

    const next: Announcement = {
      id: `comunicado-${Date.now()}`,
      title: cleanTitle,
      category,
      message: cleanMessage,
      createdAt: new Date().toISOString()
    };
    persist([next, ...items]);
    setTitle("");
    setCategory("General");
    setMessage("");
  }

  function remove(id: string) {
    if (!window.confirm("¿Deseas eliminar este comunicado de la demostración?")) return;
    persist(items.filter((item) => item.id !== id));
  }

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">INFORMACIÓN INTERNA · VISTA DE PRUEBA</div>
          <h1 className="page-title">Comunicados</h1>
          <p className="page-description">Publica y consulta avisos informativos para el equipo Cesi Cake.</p>
        </div>
        <span className="date-pill">Datos locales de demostración</span>
      </header>

      <div className="announcement-layout">
        <section className="panel announcement-compose">
          <div className="record-section-heading">
            <span>+</span>
            <div><h2>Crear comunicado</h2><p>Este contenido solo estará disponible en este navegador.</p></div>
          </div>
          <form className="announcement-form" onSubmit={publish}>
            <label>
              Título del comunicado
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="Ej. Reunión de equipo" required />
            </label>
            <label>
              Categoría
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option>General</option>
                <option>Operaciones</option>
                <option>Administración</option>
                <option>Recordatorio</option>
              </select>
            </label>
            <label>
              Contenido
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={6} maxLength={2000} placeholder="Escribe la información que deseas comunicar…" required />
            </label>
            <div className="announcement-form-footer">
              <span>{message.length}/2000 caracteres</span>
              <button className="primary-button" type="submit" disabled={!loaded}>Publicar comunicado</button>
            </div>
          </form>
          {notice && <p className="announcement-notice" role="status">{notice}</p>}
        </section>

        <section className="panel announcement-list-panel">
          <div className="announcement-list-heading">
            <div><h2>Tablón de comunicados</h2><p>{loaded ? `${items.length} comunicado(s) registrado(s)` : "Cargando…"}</p></div>
            <input aria-label="Buscar comunicados" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar…" />
          </div>
          {!loaded ? <p className="record-placeholder">Cargando comunicados…</p> : filtered.length === 0 ? (
            <div className="training-empty">
              <strong>{items.length === 0 ? "Todavía no hay comunicados." : "No se encontraron comunicados."}</strong>
              <p>{items.length === 0 ? "Cuando publiques un aviso, aparecerá en este espacio." : "Prueba con otra palabra."}</p>
            </div>
          ) : (
            <div className="announcement-list">
              {filtered.map((item) => (
                <article className="announcement-card" key={item.id}>
                  <div className="announcement-card-top">
                    <span className="announcement-category">{item.category}</span>
                    <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.message}</p>
                  <div className="announcement-card-footer">
                    <span>Publicado desde esta demostración</span>
                    <button type="button" className="text-button announcement-delete" onClick={() => remove(item.id)}>Eliminar</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      <p className="management-footnote">Los comunicados se almacenan en localStorage de este navegador. No se envían notificaciones ni se comparten con otros usuarios.</p>
    </main>
  );
}
