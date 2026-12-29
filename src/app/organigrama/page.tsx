"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Department = { id: string; name: string; description: string; active: boolean };
type Position = { id: string; departmentId: string; name: string; description: string; reportsTo: string; active: boolean };

const DEPARTMENTS_KEY = "cesicake-portal-departments";
const POSITIONS_KEY = "cesicake-portal-positions";

function PositionNode({
  position,
  positions,
  departments,
  path = [],
}: {
  position: Position;
  positions: Position[];
  departments: Department[];
  path?: string[];
}) {
  const nextPath = [...path, position.id];
  const children = positions.filter((item) => item.reportsTo === position.id && item.id !== position.id);
  const department = departments.find((item) => item.id === position.departmentId);

  return (
    <li className="org-tree-node">
      <article className="org-position-card">
        <span className="org-department-tag">{department?.name ?? "Departamento no disponible"}</span>
        <strong>{position.name}</strong>
        <span className="org-vacancy">Puesto sin titular asignado</span>
        {position.description && <p>{position.description}</p>}
      </article>
      {children.length > 0 && (
        <ul className="org-tree-children">
          {children.map((child) => path.includes(child.id) ? (
            <li className="org-tree-node" key={child.id}>
              <article className="org-position-card org-cycle-card">
                <strong>{child.name}</strong>
                <span className="org-vacancy">Relación circular detectada</span>
              </article>
            </li>
          ) : (
            <PositionNode key={child.id} position={child} positions={positions} departments={departments} path={nextPath} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function OrganigramaPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedDepartments = localStorage.getItem(DEPARTMENTS_KEY);
      const savedPositions = localStorage.getItem(POSITIONS_KEY);
      if (savedDepartments) setDepartments(JSON.parse(savedDepartments) as Department[]);
      if (savedPositions) setPositions(JSON.parse(savedPositions) as Position[]);
    } catch {
      setDepartments([]);
      setPositions([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  const activeDepartments = useMemo(() => departments.filter((item) => item.active), [departments]);
  const activePositions = useMemo(() => positions.filter((item) => item.active), [positions]);
  const validParentIds = useMemo(() => new Set(activePositions.map((item) => item.id)), [activePositions]);
  const roots = useMemo(
    () => activePositions.filter((item) => !item.reportsTo || !validParentIds.has(item.reportsTo)),
    [activePositions, validParentIds],
  );
  const reachableIds = useMemo(() => {
    const visited = new Set<string>();
    const visit = (id: string, path: Set<string>) => {
      if (path.has(id) || visited.has(id)) return;
      visited.add(id);
      const nextPath = new Set(path);
      nextPath.add(id);
      activePositions.filter((item) => item.reportsTo === id && item.id !== id).forEach((child) => visit(child.id, nextPath));
    };
    roots.forEach((root) => visit(root.id, new Set<string>()));
    return visited;
  }, [activePositions, roots]);
  const unrepresented = activePositions.filter((item) => !reachableIds.has(item.id));

  if (!loaded) return <main className="management-page"><p className="page-description">Cargando organigrama…</p></main>;

  return (
    <main className="management-page">
      <header className="management-header">
        <div>
          <Link href="/" className="back-link">← Volver al resumen</Link>
          <div className="eyebrow">ESTRUCTURA ORGANIZACIONAL</div>
          <h1 className="page-title">Organigrama de Cesi Cake</h1>
          <p className="page-description">Visualiza los departamentos y las relaciones jerárquicas definidas para cada puesto.</p>
        </div>
        <Link href="/organizacion" className="primary-button org-edit-link">Administrar estructura</Link>
      </header>

      <section className="organization-summary">
        <article className="management-card"><div className="stat-top"><span>Departamentos activos</span><div className="stat-icon">▦</div></div><div className="stat-number">{activeDepartments.length}</div><div className="stat-note">Áreas registradas</div></article>
        <article className="management-card"><div className="stat-top"><span>Puestos activos</span><div className="stat-icon">▤</div></div><div className="stat-number">{activePositions.length}</div><div className="stat-note">Cargos definidos</div></article>
      </section>

      {activePositions.length === 0 ? (
        <section className="panel org-empty">
          <div className="record-placeholder">
            <strong>Aún no hay puestos para mostrar.</strong>
            <p>Registra primero los departamentos y puestos. Luego podrás visualizar aquí la estructura jerárquica.</p>
            <Link href="/organizacion" className="org-inline-link">Ir a departamentos y puestos →</Link>
          </div>
        </section>
      ) : (
        <section className="panel org-chart-panel">
          <div className="org-chart-heading">
            <div><h2>Estructura jerárquica</h2><p>Los cargos se muestran sin asignar personas hasta completar los expedientes del personal.</p></div>
            <span className="date-pill">Vista de prueba</span>
          </div>
          <div className="org-chart-scroll">
            <ul className="org-tree">
              {roots.map((position) => <PositionNode key={position.id} position={position} positions={activePositions} departments={departments} />)}
              {unrepresented.length > 0 && (
                <li className="org-tree-node org-unlinked">
                  <div className="org-unlinked-heading">Puestos sin jerarquía raíz (revisar relaciones)</div>
                  <ul className="org-tree-children">
                    {unrepresented.map((position) => (
                      <PositionNode key={position.id} position={position} positions={activePositions} departments={departments} />
                    ))}
                  </ul>
                </li>
              )}
            </ul>
          </div>
        </section>
      )}

      <p className="management-footnote">El organigrama lee los departamentos y puestos guardados en el almacenamiento local de este navegador. Todavía no es una estructura compartida ni está conectado a expedientes reales. Las personas y sus titulares se incorporarán cuando se habilite la integración segura con la base de datos.</p>
    </main>
  );
}
