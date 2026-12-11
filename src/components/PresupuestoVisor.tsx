'use client';

import { useState } from 'react';

interface Pdf { id: number; nombre: string }

export default function PresupuestoVisor({ pdfs }: { pdfs: Pdf[] }) {
    const [abierto, setAbierto] = useState(false);
    const [sel, setSel] = useState(pdfs[pdfs.length - 1]?.id);
    const actual = pdfs.find(p => p.id === sel) || pdfs[pdfs.length - 1];
    if (!actual) return null;
    return (
        <>
            <button type="button" className="pv-btn" onClick={() => setAbierto(true)}>Ver presupuesto</button>
            <aside className={`pv${abierto ? ' pv-abierto' : ''}`} aria-label="Presupuesto en PDF">
                <div className="pv-cab">
                    <b>Presupuesto</b>
                    {pdfs.length > 1 && (
                        <select value={actual.id} onChange={e => setSel(Number(e.target.value))} className="form-input" style={{ padding: '.2rem 1.6rem .2rem .5rem', fontSize: '.8rem', maxWidth: 190 }}>
                            {pdfs.map((p, i) => <option key={p.id} value={p.id}>{p.nombre || `Presupuesto ${i + 1}`}</option>)}
                        </select>
                    )}
                    <a href={`/api/archivos/${actual.id}`} target="_blank" rel="noreferrer" className="pv-link">Abrir aparte</a>
                    <button type="button" className="pv-cerrar" onClick={() => setAbierto(false)}>Cerrar</button>
                </div>
                <iframe key={actual.id} src={`/api/archivos/${actual.id}#view=FitH&toolbar=0`} title="Presupuesto en PDF" className="pv-frame" />
            </aside>
        </>
    );
}
