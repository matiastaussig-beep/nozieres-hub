import db from './db';

export type DatosBorrador = { t: number; v: Record<string, string | boolean> };

export function leerBorradorOrden(ordenId: number, modo: 'completar' | 'editar'): DatosBorrador | null {
    const r = db.prepare('SELECT datos, actualizado FROM orden_borradores WHERE clave = ?').get(`orden-${ordenId}-${modo}`) as { datos: string; actualizado: string } | undefined;
    if (!r) return null;
    try { return { t: new Date(r.actualizado).getTime(), v: JSON.parse(r.datos) }; } catch { return null; }
}
