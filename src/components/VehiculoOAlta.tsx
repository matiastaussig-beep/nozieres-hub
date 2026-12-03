'use client';

import { useState, useEffect, useRef } from 'react';
import SearchableSelect from './SearchableSelect';

/** Elegir un vehículo ya cargado o darlo de alta (con su cliente) en la misma pantalla de la agenda. */
export default function VehiculoOAlta({ options, defaultValue }: { options: { value: string; label: string }[]; defaultValue?: string }) {
    const [nuevo, setNuevo] = useState(false);
    const [patente, setPatente] = useState('');
    const [info, setInfo] = useState<{ existe: boolean; marca?: string; modelo?: string; anio?: number; titular?: string; anioDesde?: number; anioHasta?: number } | null>(null);
    const [marca, setMarca] = useState('');
    const [modelo, setModelo] = useState('');
    const [anio, setAnio] = useState('');
    const [marcas, setMarcas] = useState<string[]>([]);
    const [modelos, setModelos] = useState<string[]>([]);
    const anioTocado = useRef(false);

    useEffect(() => { if (nuevo && !marcas.length) fetch('/api/vehiculo-info?catalogo=1').then(r => r.json()).then(j => setMarcas(j.marcas || [])).catch(() => {}); }, [nuevo, marcas.length]);
    useEffect(() => {
        const p = patente.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        if (p.length < 6) { setInfo(null); return; }
        const t = setTimeout(() => {
            fetch('/api/vehiculo-info?patente=' + p).then(r => r.json()).then(j => {
                setInfo(j);
                if (j.existe) { setMarca(j.marca || ''); setModelo(j.modelo || ''); setAnio(j.anio ? String(j.anio) : ''); }
                else if (j.anio && !anioTocado.current) setAnio(String(j.anio));
            }).catch(() => {});
        }, 350);
        return () => clearTimeout(t);
    }, [patente]);
    useEffect(() => {
        const m = marca.trim().toUpperCase();
        if (m.length < 2) { setModelos([]); return; }
        const t = setTimeout(() => { fetch('/api/vehiculo-info?marca=' + encodeURIComponent(m)).then(r => r.json()).then(j => setModelos(j.modelos || [])).catch(() => {}); }, 300);
        return () => clearTimeout(t);
    }, [marca]);
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.7rem' }}>
            <input type="hidden" name="es_nuevo" value={nuevo ? '1' : '0'} />
            {!nuevo ? (
                <div className="form-group"><label>Vehículo / cliente *</label>
                    <SearchableSelect name="vehiculo_id" required options={options} defaultValue={defaultValue} />
                    <button type="button" className="btn-primary" onClick={() => setNuevo(true)} style={{ marginTop: '.5rem', alignSelf: 'flex-start', background: 'rgba(37,211,102,.14)', color: '#4ade80', border: '1px solid rgba(37,211,102,.35)' }}>
                        ＋ Cliente o vehículo nuevo
                    </button>
                </div>
            ) : (
                <div style={{ border: '1px solid rgba(37,211,102,.35)', borderRadius: 12, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '.8rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.5rem' }}>
                        <b>Cliente y vehículo nuevos</b>
                        <button type="button" onClick={() => setNuevo(false)} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer' }}>← Elegir uno ya cargado</button>
                    </div>
                    <p style={{ fontSize: '.78rem', color: 'var(--text-muted)', margin: 0 }}>Si la patente ya existe, se usa ese vehículo y su titular. No hace falta cargar nada más.</p>
                    {info?.existe && <div style={{ background: 'rgba(34,197,94,.12)', border: '1px solid rgba(34,197,94,.4)', borderRadius: 8, padding: '.6rem .8rem', fontSize: '.88rem' }}>✅ <b>Esta patente ya está cargada:</b> {[info.marca, info.modelo, info.anio].filter(Boolean).join(' ')} · titular {info.titular}. Se va a usar ese vehículo; no hace falta completar nada más.</div>}
                    {info && !info.existe && info.anio && <div style={{ background: 'rgba(251,191,36,.1)', border: '1px solid rgba(251,191,36,.35)', borderRadius: 8, padding: '.5rem .8rem', fontSize: '.82rem' }}>💡 Por la patente, el año es aproximadamente <b>{info.anio}</b> (suelen ser {info.anioDesde}–{info.anioHasta}). Confirmalo con la cédula.</div>}
                    <datalist id="lista-marcas">{marcas.map(m => <option key={m} value={m} />)}</datalist>
                    <datalist id="lista-modelos">{modelos.map(m => <option key={m} value={m} />)}</datalist>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: '.8rem' }}>
                        <div className="form-group"><label>Patente *</label><input className="form-input" name="nuevo_patente" required style={{ textTransform: 'uppercase' }} placeholder="AB123CD" value={patente} onChange={e => setPatente(e.target.value)} autoComplete="off" /></div>
                        <div className="form-group"><label>Tipo</label><select className="form-input" name="nuevo_tipo" defaultValue="Auto"><option>Auto</option><option>Camioneta</option><option value="Camion">Camión</option></select></div>
                        <div className="form-group"><label>Marca</label><input className="form-input" name="nuevo_marca" list="lista-marcas" value={marca} onChange={e => setMarca(e.target.value)} autoComplete="off" /></div>
                        <div className="form-group"><label>Modelo</label><input className="form-input" name="nuevo_modelo" list="lista-modelos" value={modelo} onChange={e => setModelo(e.target.value)} autoComplete="off" /></div>
                        <div className="form-group"><label>Año</label><input className="form-input" name="nuevo_anio" inputMode="numeric" maxLength={4} value={anio} onChange={e => { anioTocado.current = true; setAnio(e.target.value); }} /></div>
                        <div className="form-group"><label>Nombre del cliente *</label><input className="form-input" name="nuevo_nombre" /></div>
                        <div className="form-group"><label>Teléfono (WhatsApp) *</label><input className="form-input" name="nuevo_telefono" inputMode="tel" placeholder="388 6705166" /></div>
                        <div className="form-group"><label>Mail</label><input className="form-input" type="email" name="nuevo_email" /></div>
                        <div className="form-group"><label>DNI</label><input className="form-input" name="nuevo_dni" inputMode="numeric" /></div>
                    </div>
                </div>
            )}
        </div>
    );
}
