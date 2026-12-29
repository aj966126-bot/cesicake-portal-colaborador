"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type InstitutionalDocument = {
  id: string;
  title: string;
  category: string;
  description: string;
  referenceUrl: string;
  audience: string;
  createdAt: string;
};

const STORAGE_KEY = "cesicake-portal-institutional-documents";

function safeExternalUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : "";
  } catch {
    return "";
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-DO", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

export default function DocumentosPage() {
  const [items, setItems] = useState<InstitutionalDocument[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Todas");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Políticas");
  const [description, setDescription] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [audience, setAudience] = useState("Todo el personal");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = stored ? JSON.parse(stored) : [];
      setItems(Array.isArray(parsed) ? parsed : []);
    } catch {
      setItems([]);
      setNotice("No se pudieron leer los documentos guardados en este navegador.");
    } finally {
      setLoaded(true);
    }
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return items.filter((item) =>
      (categoryFilter === "Todas" || item.category === categoryFilter) &&
      `${item.title} ${item.category} ${item.description} ${item.audience}`.toLocaleLowerCase("es").includes(term)
    );
  }, [items, query, categoryFilter]);

  function persist(next: InstitutionalDocument[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setItems(next);
      setNotice("El catálogo se guardó en este navegador.");
    } catch {
      setNotice("No fue posible guardar los cambios en este navegador.");
    }
  }

  function addDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const cleanUrl = referenceUrl.trim() ? safeExternalUrl(referenceUrl.trim()) : "";
    if (!cleanTitle) {
      setNotice("Escribe el nombre del documento.");
      return;
    }
    if (referenceUrl.trim() && !cleanUrl) {
      setNotice("La referencia debe ser un enlace HTTP o HTTPS válido.");
      return;
    }
    const next: InstitutionalDocument = {
      id: `documento-${Date.now()}`,
      title: cleanTitle,
      category,
      description: cleanDescription,
      referenceUrl: cleanUrl,
      audience,
      createdAt: new Date().toISOString()
    };
    persist([next, ...items]);
    setTitle("");
    setCategory("Políticas");
    setDescription("");
    setReferenceUrl("");
    setAudience("Todo el personal");
  }

  function removeDocument(id: string) {
    if (!window.confirm("¿Deseas eliminar esta referencia del catálogo de demostración?")) return;
    persist(items.filter((item) => item.id !== id));
  }

  const categories = ["Todas", "Políticas", "Procedimientos", "Formularios", "Manuales", "Otros"];

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">RECURSOS INTERNOS · VISTA DE PRUEBA</div>
          <h1 className="page-title">Documentos institucionales</h1>
          <p className="page-description">Organiza las referencias a políticas, procedimientos, formularios y materiales de Cesi Cake.</p>
        </div>
        <span className="date-pill">Catálogo local de demostración</span>
      </header>

      <section className="panel institutional-docs-notice">
        <strong>Alcance de esta versión</strong>
        <p>Este módulo guarda un catálogo de referencias en el navegador. No carga archivos ni controla permisos reales. Para abrir un documento, puedes asociar un enlace HTTPS compartido por la organización.</p>
      </section>

      <div className="institutional-docs-layout">
        <section className="panel institutional-docs-form">
          <div className="record-section-heading"><span>+</span><div><h2>Agregar referencia</h2><p>Registra los datos básicos del recurso.</p></div></div>
          <form className="announcement-form" onSubmit={addDocument}>
            <label>Nombre del documento<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="Ej. Reglamento interno" required /></label>
            <label>Categoría<select value={category} onChange={(event) => setCategory(event.target.value)}><option>Políticas</option><option>Procedimientos</option><option>Formularios</option><option>Manuales</option><option>Otros</option></select></label>
            <label>Descripción<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} maxLength={500} placeholder="Describe brevemente el contenido." /></label>
            <label>Enlace del documento (opcional)<input type="url" value={referenceUrl} onChange={(event) => setReferenceUrl(event.target.value)} placeholder="https://…" /></label>
            <label>Dirigido a<select value={audience} onChange={(event) => setAudience(event.target.value)}><option>Todo el personal</option><option>Administración y Gerencia</option><option>Supervisores</option><option>Producción</option><option>Servicio al cliente</option></select></label>
            <button className="primary-button" type="submit" disabled={!loaded}>Agregar al catálogo</button>
          </form>
          {notice && <p className="announcement-notice" role="status">{notice}</p>}
        </section>

        <section className="panel institutional-docs-library">
          <div className="announcement-list-heading">
            <div><h2>Biblioteca institucional</h2><p>{loaded ? `${items.length} referencia(s) registrada(s)` : "Cargando…"}</p></div>
            <input aria-label="Buscar documentos" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar documento…" />
          </div>
          <div className="training-filters" aria-label="Filtrar documentos">
            {categories.map((item) => <button type="button" key={item} className={categoryFilter === item ? "active" : ""} onClick={() => setCategoryFilter(item)}>{item}</button>)}
          </div>
          {!loaded ? <p className="record-placeholder">Cargando catálogo…</p> : filtered.length === 0 ? (
            <div className="training-empty"><strong>{items.length === 0 ? "Todavía no hay documentos en el catálogo." : "No hay resultados para esta búsqueda."}</strong><p>{items.length === 0 ? "Agrega una referencia para comenzar a organizar los recursos internos." : "Cambia el filtro o intenta con otra palabra."}</p></div>
          ) : (
            <div className="institutional-docs-list">
              {filtered.map((item) => (
                <article className="institutional-doc-card" key={item.id}>
                  <div className="institutional-doc-icon" aria-hidden="true">▤</div>
                  <div className="institutional-doc-content">
                    <div className="institutional-doc-meta"><span className="announcement-category">{item.category}</span><time>{formatDate(item.createdAt)}</time></div>
                    <h3>{item.title}</h3>
                    {item.description && <p>{item.description}</p>}
                    <div className="institutional-doc-audience">Dirigido a: {item.audience}</div>
                    <div className="institutional-doc-actions">
                      {item.referenceUrl ? <a className="text-button" href={safeExternalUrl(item.referenceUrl) || undefined} target="_blank" rel="noopener noreferrer">Abrir documento ↗</a> : <span className="institutional-doc-no-link">Sin enlace asociado</span>}
                      <button type="button" className="text-button announcement-delete" onClick={() => removeDocument(item.id)}>Eliminar referencia</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      <p className="management-footnote">Los datos se guardan en localStorage y solo están disponibles en este navegador. La selección “Dirigido a” es informativa en esta demostración: todavía no aplica restricciones de acceso.</p>
    </main>
  );
}
