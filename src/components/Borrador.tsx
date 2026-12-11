'use client';
import { useEffect, useRef, useState } from 'react';
import { guardarBorradorOrdenAction, borrarBorradorOrdenAction } from '@/lib/taller-actions';

// Guarda en este equipo lo que se va cargando en el formulario. Si algo falla al guardar o se cierra la pantalla,
// al volver a abrirlo se recupera todo. No toca la base de datos ni envía nada al servidor.
const PREFIJO = 'borrador:';
const VIDA_MS = 3 * 24 * 3600 * 1000;

type Datos = { t: number; v: Record<string, string | boolean> };

export default function Borrador({ clave, ordenId, modo, servidor }: { clave: string; ordenId?: number; modo?: 'completar' | 'editar'; servidor?: Datos | null }) {
    const ancla = useRef<HTMLSpanElement>(null);
    const [recuperado, setRecuperado] = useState(false);
    const k = PREFIJO + clave;

    useEffect(() => {
        const form = ancla.current?.closest('form') as HTMLFormElement | null;
        if (!form) return;
        // Limpieza de borradores viejos
        try {
            for (let i = localStorage.length - 1; i >= 0; i--) {
                const nombre = localStorage.key(i);
                if (!nombre || !nombre.startsWith(PREFIJO)) continue;
                const t = JSON.parse(localStorage.getItem(nombre) || '{}').t;
                if (!t || Date.now() - t > VIDA_MS) localStorage.removeItem(nombre);
            }
        } catch { /* sin acceso al almacenamiento: se sigue sin borrador */ }

        const campos = () => Array.from(form.elements).filter((el): el is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement => {
            const e = el as HTMLInputElement;
            if (!e.name || e.disabled) return false;
            if (['file', 'password', 'hidden', 'submit', 'button'].includes(e.type)) return false;
            if (e.name.startsWith('firma')) return false;
            return true;
        });
        const poner = (el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, valor: string | boolean) => {
            const e = el as HTMLInputElement;
            if (e.type === 'checkbox' || e.type === 'radio') {
                const quiere = valor === true;
                if (e.checked !== quiere) e.click();   // dispara el evento que espera el formulario
                return;
            }
            const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, String(valor));
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        };

        // Recuperar
        try {
            // Se usa el más reciente entre lo guardado en este equipo y lo guardado en el servidor (otro equipo)
            let local: Datos | null = null;
            try { const raw = localStorage.getItem(k); if (raw) local = JSON.parse(raw) as Datos; } catch { /* */ }
            const elegido = local && servidor ? (servidor.t > local.t ? servidor : local) : (local || servidor || null);
            if (elegido) {
                const v = elegido.v;
                let alguno = false;
                for (const el of campos()) {
                    const e = el as HTMLInputElement;
                    const id = e.type === 'radio' || e.type === 'checkbox' ? `${e.name}=${e.value}` : e.name;
                    if (!(id in v)) continue;
                    const guardado = v[id];
                    const actual = e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value;
                    if (guardado !== actual && guardado !== '' && guardado !== false) { poner(el, guardado); alguno = true; }
                }
                if (alguno) setRecuperado(true);
            }
        } catch { /* borrador dañado: se ignora */ }

        // Guardar mientras se escribe
        let espera: ReturnType<typeof setTimeout> | undefined;
        let espSrv: ReturnType<typeof setTimeout> | undefined;
        const guardar = () => {
            clearTimeout(espera);
            espera = setTimeout(() => {
                try {
                    const v: Record<string, string | boolean> = {};
                    for (const el of campos()) {
                        const e = el as HTMLInputElement;
                        if (e.type === 'checkbox' || e.type === 'radio') v[`${e.name}=${e.value}`] = e.checked;
                        else v[e.name] = e.value;
                    }
                    localStorage.setItem(k, JSON.stringify({ t: Date.now(), v }));
                    if (ordenId && modo) { clearTimeout(espSrv); espSrv = setTimeout(() => { guardarBorradorOrdenAction(ordenId, modo, v).catch(() => { /* sin conexión: queda en este equipo */ }); }, 1500); }
                } catch { /* sin espacio o sin acceso: no pasa nada */ }
            }, 600);
        };
        form.addEventListener('input', guardar);
        form.addEventListener('change', guardar);
        return () => { clearTimeout(espera); clearTimeout(espSrv); form.removeEventListener('input', guardar); form.removeEventListener('change', guardar); };
    }, [k]);

    const descartar = async () => {
        try { localStorage.removeItem(k); } catch { /* */ }
        if (ordenId && modo) { try { await borrarBorradorOrdenAction(ordenId, modo); } catch { /* */ } }
        window.location.reload();
    };

    return (
        <span ref={ancla} style={{ display: 'contents' }}>
            {recuperado && (
                <div style={{ background: 'rgba(250,204,21,.12)', border: '1px solid rgba(250,204,21,.4)', borderRadius: 10, padding: '.7rem 1rem', fontSize: '.9rem', display: 'flex', gap: '.8rem', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    <span>Recuperamos lo que habías cargado antes. Revisalo y guardá.</span>
                    <button type="button" className="btn-primary" style={{ background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)', padding: '.3rem .8rem' }} onClick={descartar}>Empezar de cero</button>
                </div>
            )}
        </span>
    );
}
