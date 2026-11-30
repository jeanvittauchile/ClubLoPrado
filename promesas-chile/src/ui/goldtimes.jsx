import React, { useState } from 'react';
import { DB } from '../lib/db.js';
import { useStore, useToast, Button, Icon } from './components.jsx';

/* ============================================================
   goldtimes.jsx — Tablas editables de tiempos de referencia:
   Oro Sudamericano y Marcas mínimas (misma distribución).
   ============================================================ */

/* Tabla editable Prueba | Damas | Varones con pestañas por categoría.
   table: clave en el estado ('goldTimes' | 'minTimes').
   info(cat): texto de ayuda de la categoría activa. */
function RefTimesView({ title, cats, defaults, table, onUpdate, onReset, info }) {
  const st = useStore();
  const toast = useToast();
  const [cat, setCat] = useState(cats[0].id);
  const [editing, setEditing] = useState(null); // { prueba, f, m }

  const custom = st[table] || {};
  const customCat = custom[cat] || {};
  const hasCustom = Object.keys(customCat).some(g => Object.keys(customCat[g] || {}).length > 0);
  const catObj = cats.find(c => c.id === cat);

  function startEdit(prueba, curF, curM) {
    setEditing({ prueba, f: curF || '', m: curM || '' });
  }

  function saveEdit() {
    const key = DB.EVENT_KEY[editing.prueba];
    if (key) {
      onUpdate(cat, 'F', key, editing.f.trim() || null);
      onUpdate(cat, 'M', key, editing.m.trim() || null);
    }
    setEditing(null);
    toast('Tiempo actualizado');
  }

  function resetCat() {
    onReset(cat);
    setEditing(null);
    toast('Tiempos restaurados a valores por defecto');
  }

  return (
    <div>
      <div className="toolbar">
        <div className="tabs">
          {cats.map(c => (
            <button
              key={c.id}
              className={`tab ${cat === c.id ? 'active' : ''}`}
              onClick={() => { setCat(c.id); setEditing(null); }}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        {hasCustom && (
          <Button variant="ghost" icon="refresh" onClick={resetCat}>
            Restaurar por defecto
          </Button>
        )}
      </div>

      <div className="card card-pad" style={{ background: 'var(--cyan-050)', borderColor: 'var(--cyan-100)', marginBottom: 18 }}>
        <div style={{ fontSize: 13, color: 'var(--cyan-700)', lineHeight: 1.5 }}>
          <strong>{title} — {catObj?.label}</strong>
          {' '}· {info(catObj)}
          {' '}Haz clic en <Icon name="edit" style={{ width: 13, height: 13, display: 'inline', verticalAlign: 'middle' }} /> para editar una prueba.
          Los valores modificados se muestran en <strong style={{ color: 'var(--cyan-700)' }}>azul</strong>.
          {hasCustom && <span style={{ marginLeft: 6, fontWeight: 700 }}>· Hay valores personalizados activos.</span>}
        </div>
      </div>

      <div className="card">
        <table className="tbl">
          <thead>
            <tr>
              <th>Prueba</th>
              <th>Damas</th>
              <th>Varones</th>
              <th style={{ textAlign: 'right', width: 56 }}></th>
            </tr>
          </thead>
          <tbody>
            {DB.PRUEBAS.map(prueba => {
              const key = DB.EVENT_KEY[prueba];
              const defF = defaults[cat]?.F?.[key];
              const defM = defaults[cat]?.M?.[key];
              const custF = custom[cat]?.F?.[key];
              const custM = custom[cat]?.M?.[key];
              const curF = custF ?? defF;
              const curM = custM ?? defM;
              const isRow = editing?.prueba === prueba;

              const show = (cur, cust) => (
                <span style={{ fontVariantNumeric: 'tabular-nums', color: cust ? 'var(--cyan-700)' : 'inherit', fontWeight: cust ? 700 : 500 }}>
                  {cur || <span style={{ color: 'var(--slate-300)' }}>—</span>}
                  {cust && <span style={{ fontSize: 10, marginLeft: 5, color: 'var(--cyan-500)', fontWeight: 600 }}>editado</span>}
                </span>
              );
              const input = (field, def, autoFocus) => (
                <input
                  className="input"
                  style={{ width: 110, padding: '4px 8px', fontSize: 13 }}
                  value={editing[field]}
                  onChange={e => setEditing(ed => ({ ...ed, [field]: e.target.value }))}
                  placeholder={def || 'MM:SS.cc'}
                  autoFocus={autoFocus}
                />
              );

              return (
                <tr key={prueba}>
                  <td style={{ fontWeight: 600 }}>{prueba}</td>
                  <td>{isRow ? input('f', defF, true) : show(curF, custF)}</td>
                  <td>{isRow ? input('m', defM, false) : show(curM, custM)}</td>
                  <td style={{ textAlign: 'right' }}>
                    {isRow ? (
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="btn-icon" title="Guardar" onClick={saveEdit}><Icon name="check" /></button>
                        <button className="btn-icon" title="Cancelar" onClick={() => setEditing(null)}><Icon name="x" /></button>
                      </div>
                    ) : (
                      <button className="btn-icon" title="Editar" onClick={() => startEdit(prueba, curF, curM)}>
                        <Icon name="edit" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GoldTimesView() {
  return (
    <RefTimesView
      title="Oro Sudamericano"
      cats={DB.GOLD_CATS}
      defaults={DB.DEFAULT_GOLD_TIMES}
      table="goldTimes"
      onUpdate={DB.updateGoldTime}
      onReset={DB.resetGoldTimes}
      info={() => 'Tiempos de referencia para el cálculo de cercanía a la marca.'}
    />
  );
}

function MinTimesView() {
  return (
    <RefTimesView
      title="Marcas mínimas"
      cats={DB.MIN_CATS}
      defaults={DB.DEFAULT_MIN_TIMES}
      table="minTimes"
      onUpdate={DB.updateMinTime}
      onReset={DB.resetMinTimes}
      info={(c) => c?.pct
        ? `50, 100 y 200 libre con marca fija; el resto de las pruebas corresponde al ${c.pct} de la marca JJ.PP "A". En 50 espalda, pecho y mariposa la marca es el 16° del ranking.`
        : 'Marca de referencia de los JJ.PP "A". No tiene marca en 50, 100 y 200 libre ni en las 50 de estilo.'}
    />
  );
}

export { GoldTimesView, MinTimesView };
