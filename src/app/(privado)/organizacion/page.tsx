"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type Department = { id: string; name: string; description: string; active: boolean };
type Position = { id: string; departmentId: string; name: string; description: string; reportsTo: string; active: boolean };
const DEPARTMENTS_KEY = "cesicake-portal-departments";
const POSITIONS_KEY = "cesicake-portal-positions";

export default function OrganizationPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [departmentName, setDepartmentName] = useState("");
  const [departmentDescription, setDepartmentDescription] = useState("");
  const [positionName, setPositionName] = useState("");
  const [positionDescription, setPositionDescription] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [reportsTo, setReportsTo] = useState("");
  const [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedDepartments = localStorage.getItem(DEPARTMENTS_KEY);
      const savedPositions = localStorage.getItem(POSITIONS_KEY);
      if (savedDepartments) setDepartments(JSON.parse(savedDepartments) as Department[]);
      if (savedPositions) setPositions(JSON.parse(savedPositions) as Position[]);
    } catch {
      setNotice("No fue posible leer los datos locales guardados.");
    } finally {
      setLoaded(true);
    }
  }, []);

  const activeDepartments = useMemo(() => departments.filter((item) => item.active), [departments]);
  const activePositions = useMemo(() => positions.filter((item) => item.active), [positions]);

  function saveDepartments(next: Department[]) {
    setDepartments(next);
    localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(next));
  }
  function savePositions(next: Position[]) {
    setPositions(next);
    localStorage.setItem(POSITIONS_KEY, JSON.stringify(next));
  }
  function addDepartment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = departmentName.trim();
    if (!name) return;
    if (departments.some((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      setNotice("Ya existe un departamento con ese nombre.");
      return;
    }
    saveDepartments([{ id: crypto.randomUUID(), name, description: departmentDescription.trim(), active: true }, ...departments]);
    setDepartmentName("");
    setDepartmentDescription("");
    setNotice("Departamento agregado a la vista de prueba.");
  }
  function addPosition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = positionName.trim();
    if (!name || !departmentId) return;
    if (positions.some((item) => item.departmentId === departmentId && item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      setNotice("Ese puesto ya existe en el departamento seleccionado.");
      return;
    }
    savePositions([{ id: crypto.randomUUID(), departmentId, name, description: positionDescription.trim(), reportsTo, active: true }, ...positions]);
    setPositionName("");
    setPositionDescription("");
    setReportsTo("");
    setNotice("Puesto agregado a la vista de prueba.");
  }
  function toggleDepartment(item: Department) {
    const nextActive = !item.active;
    if (!nextActive && positions.some((position) => position.departmentId === item.id && position.active)) {
      setNotice("No puedes desactivar este departamento mientras tenga puestos activos. Desactiva primero sus puestos.");
      return;
    }
    saveDepartments(departments.map((row) => row.id === item.id ? { ...row, active: nextActive } : row));
    setNotice("Estado del departamento actualizado.");
  }
  function togglePosition(item: Position) {
    savePositions(positions.map((row) => row.id === item.id ? { ...row, active: !row.active } : row));
    setNotice("Estado del puesto actualizado.");
  }
  const departmentLabel = (id: string) => departments.find((item) => item.id === id)?.name ?? "Departamento no disponible";
  const positionLabel = (id: string) => positions.find((item) => item.id === id)?.name ?? "Sin puesto superior";

  if (!loaded) return <main className="management-page"><p className="page-description">Cargando estructura…</p></main>;

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">ESTRUCTURA ORGANIZACIONAL</div>
          <h1 className="page-title">Departamentos y puestos</h1>
          <p className="page-description">Define las áreas y los cargos que servirán de base para el organigrama de Cesi Cake.</p>
        </div>
        <span className="date-pill">Vista de prueba</span>
      </header>

      {notice && <div className="draft-notice" role="status">{notice}</div>}

      <section className="organization-summary">
        <article className="management-card"><div className="stat-top"><span>Departamentos</span><div className="stat-icon">▦</div></div><div className="stat-number">{departments.length}</div><div className="stat-note">{activeDepartments.length} activos</div></article>
        <article className="management-card"><div className="stat-top"><span>Puestos</span><div className="stat-icon">▤</div></div><div className="stat-number">{positions.length}</div><div className="stat-note">{activePositions.length} activos</div></article>
      </section>

      <section className="organization-grid">
        <article className="panel organization-panel">
          <div className="panel-heading"><div><h2>Departamentos</h2><p className="panel-description">Áreas funcionales de la empresa.</p></div></div>
          <form className="organization-form" onSubmit={addDepartment}>
            <label>Nombre del departamento *<input required value={departmentName} onChange={(event) => setDepartmentName(event.target.value)} placeholder="Ej. Administración" /></label>
            <label>Descripción<input value={departmentDescription} onChange={(event) => setDepartmentDescription(event.target.value)} placeholder="Responsabilidades principales (opcional)" /></label>
            <button className="primary-button" type="submit">+ Agregar departamento</button>
          </form>
          <div className="organization-list">
            {departments.length ? departments.map((item) => (
              <div className="organization-row" key={item.id}>
                <div><strong>{item.name}</strong><span>{item.description || "Sin descripción"}</span></div>
                <div className="organization-row-actions"><span className={item.active ? "status-pill" : "status-pill status-inactive"}>{item.active ? "Activo" : "Inactivo"}</span><button type="button" className="text-button" onClick={() => toggleDepartment(item)}>{item.active ? "Desactivar" : "Activar"}</button></div>
              </div>
            )) : <div className="record-placeholder">Todavía no hay departamentos en esta vista. Agrega el primero usando el formulario.</div>}
          </div>
        </article>

        <article className="panel organization-panel">
          <div className="panel-heading"><div><h2>Puestos</h2><p className="panel-description">Cargos y relaciones de supervisión.</p></div></div>
          <form className="organization-form" onSubmit={addPosition}>
            <label>Departamento *
              <select required value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}>
                <option value="">Seleccionar departamento</option>
                {activeDepartments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>Nombre del puesto *<input required value={positionName} onChange={(event) => setPositionName(event.target.value)} placeholder="Ej. Encargado de tienda" /></label>
            <label>Descripción<input value={positionDescription} onChange={(event) => setPositionDescription(event.target.value)} placeholder="Funciones principales (opcional)" /></label>
            <label>Reporta a
              <select value={reportsTo} onChange={(event) => setReportsTo(event.target.value)}>
                <option value="">Sin puesto superior definido</option>
                {activePositions.map((item) => <option key={item.id} value={item.id}>{item.name} · {departmentLabel(item.departmentId)}</option>)}
              </select>
            </label>
            <button className="primary-button" type="submit" disabled={!activeDepartments.length}>+ Agregar puesto</button>
          </form>
          <div className="organization-list">
            {positions.length ? positions.map((item) => (
              <div className="organization-row" key={item.id}>
                <div><strong>{item.name}</strong><span>{departmentLabel(item.departmentId)} · {item.reportsTo ? "Reporta a: " + positionLabel(item.reportsTo) : "Sin puesto superior"}</span></div>
                <div className="organization-row-actions"><span className={item.active ? "status-pill" : "status-pill status-inactive"}>{item.active ? "Activo" : "Inactivo"}</span><button type="button" className="text-button" onClick={() => togglePosition(item)}>{item.active ? "Desactivar" : "Activar"}</button></div>
              </div>
            )) : <div className="record-placeholder">Primero crea un departamento y luego registra los puestos asociados.</div>}
          </div>
        </article>
      </section>
      <p className="management-footnote">Esta estructura se guarda únicamente en el almacenamiento local de este navegador. Aún no alimenta el organigrama oficial ni modifica los expedientes. La persistencia compartida y los permisos se implementarán con la conexión segura a la base de datos.</p>
    </main>
  );
}
