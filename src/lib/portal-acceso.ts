'use server';
import { redirect } from 'next/navigation';
import db from './db';
import { titularActual } from './portal';
import { tokenPortal } from './mensajes';

// Freno simple contra adivinar los 4 dígitos: 5 errores por vehículo cada 15 minutos
const intentos = new Map<string, { n: number; desde: number }>();
const VENTANA = 15 * 60 * 1000;

export async function entrarPortalAction(token: string, f: FormData) {
    const v = db.prepare('SELECT id FROM vehiculos WHERE cert_token = ?').get(token) as { id: number } | undefined;
    if (!v) redirect(`/v/${token}`);
    const ahora = Date.now();
    const reg = intentos.get(token);
    if (reg && ahora - reg.desde < VENTANA && reg.n >= 5) redirect(`/v/${token}?e=espera#portal`);
    const dig = String(f.get('digitos') ?? '').replace(/\D/g, '');
    const t = titularActual(v.id);
    const real = (t?.telefono || '').replace(/\D/g, '').slice(-4);
    if (!t || real.length < 4 || dig.length !== 4 || dig !== real) {
        const n = reg && ahora - reg.desde < VENTANA ? reg.n + 1 : 1;
        intentos.set(token, { n, desde: reg && ahora - reg.desde < VENTANA ? reg.desde : ahora });
        redirect(`/v/${token}?e=1#portal`);
    }
    intentos.delete(token);
    redirect(`/p/${tokenPortal(t.cliente_id)}`);
}
