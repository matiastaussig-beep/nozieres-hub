import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSesion } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const limpiaMarca = (m: string | null) => (m || '').trim().toUpperCase().replace(/\s+/g, ' ');
const normPlate = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Ayuda para cargar vehículos: ¿ya existe la patente? ¿qué año es (aprox.)? ¿qué marcas y modelos ya usamos?
 *  Sólo usa datos del propio Hub (no consulta registros externos ni datos de titulares). */
export async function GET(request: Request) {
    const ses = await getSesion();
    if (!ses) return NextResponse.json({ error: 'Sin sesión' }, { status: 401 });
    const url = new URL(request.url);
    const marca = limpiaMarca(url.searchParams.get('marca'));
    if (url.searchParams.get('catalogo')) {
        const marcas = (db.prepare(`SELECT UPPER(TRIM(marca)) m, COUNT(*) n FROM vehiculos WHERE marca IS NOT NULL AND TRIM(marca) != '' GROUP BY 1 HAVING n >= 3 ORDER BY n DESC`).all() as { m: string }[]).map(r => r.m);
        return NextResponse.json({ marcas });
    }
    if (marca && !url.searchParams.get('patente')) {
        const modelos = (db.prepare(`SELECT UPPER(TRIM(modelo)) m, COUNT(*) n FROM vehiculos WHERE UPPER(TRIM(marca)) = ? AND modelo IS NOT NULL AND TRIM(modelo) != '' GROUP BY 1 HAVING n >= 2 ORDER BY n DESC LIMIT 200`).all(marca) as { m: string }[]).map(r => r.m);
        return NextResponse.json({ modelos });
    }
    const patente = normPlate(url.searchParams.get('patente') || '');
    if (patente.length < 6) return NextResponse.json({ existe: false });
    const v = db.prepare(`SELECT v.marca, v.modelo, v.anio, v.tipo_vehiculo AS tipo, c.nombre AS titular FROM vehiculos v JOIN clientes c ON c.id = v.cliente_id WHERE v.patente = ?`).get(patente) as
        { marca: string | null; modelo: string | null; anio: number | null; tipo: string | null; titular: string } | undefined;
    if (v) return NextResponse.json({ existe: true, ...v });
    // Año aproximado: se estima con los vehículos ya cargados cuya patente empieza con las mismas 2 letras (formato AB123CD)
    const m = /^([A-Z]{2})\d{3}[A-Z]{2}$/.exec(patente);
    if (!m) return NextResponse.json({ existe: false });
    const anios = (db.prepare(`SELECT anio FROM vehiculos WHERE patente LIKE ? AND LENGTH(patente) = 7 AND anio BETWEEN 2015 AND 2030 ORDER BY anio`).all(m[1] + '%') as { anio: number }[]).map(r => r.anio);
    if (anios.length < 8) return NextResponse.json({ existe: false });
    const q = (p: number) => anios[Math.min(anios.length - 1, Math.floor(anios.length * p))];
    return NextResponse.json({ existe: false, anio: q(0.5), anioDesde: q(0.1), anioHasta: q(0.9), muestras: anios.length });
}
