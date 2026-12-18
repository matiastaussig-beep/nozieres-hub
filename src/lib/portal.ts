import db from './db';

export interface ServicioPortal { id: number; fecha: string; km: number | null; servicios: string[]; sucursal: string | null; proximo_fecha: string | null; proximo_km: number | null; tecnico?: string | null }

function listaServicios(o: any): string[] {
    const j = (s: string | null) => { try { return JSON.parse(s || '[]'); } catch { return []; } };
    return [...j(o.servicios_autos), ...j(o.servicios_camioneta), ...j(o.servicios_camion), ...j(o.complementos)];
}

/** Historial de un vehículo (sólo órdenes terminadas) dentro de un rango de fechas (el período de cada titular). */
export function historialVehiculo(vehiculoId: number, desde?: string | null, hasta?: string | null): ServicioPortal[] {
    const rows = db.prepare(`SELECT o.*, s.nombre sucursal_nombre FROM ordenes_trabajo o LEFT JOIN sucursales s ON s.id = o.sucursal_id
        WHERE o.vehiculo_id = ? AND o.estado = 'terminada' ORDER BY o.fecha DESC, o.id DESC`).all(vehiculoId) as any[];
    return rows.filter(o => {
        const f = String(o.fecha).slice(0, 10);
        return (!desde || f >= desde) && (!hasta || f <= hasta);
    }).map(o => ({ id: o.id, fecha: String(o.fecha).slice(0, 10), km: o.kilometraje, servicios: listaServicios(o), sucursal: o.sucursal_nombre, proximo_fecha: o.proximo_servicio_fecha, proximo_km: o.proximo_servicio_km }));
}

export function datosPortalCliente(token: string) {
    const c = db.prepare('SELECT id, nombre FROM clientes WHERE portal_token = ?').get(token) as { id: number; nombre: string } | undefined;
    if (!c) return null;
    const puntos = (db.prepare('SELECT puntos_acumulados p FROM puntos_clientes WHERE cliente_id = ?').get(c.id) as { p: number } | undefined)?.p ?? 0;
    const movimientos = db.prepare('SELECT fecha, puntos, concepto FROM puntos_historial WHERE cliente_id = ? ORDER BY id DESC LIMIT 15').all(c.id) as { fecha: string; puntos: number; concepto: string }[];
    const props = db.prepare(`SELECT p.*, v.patente, v.marca, v.modelo, v.anio, v.tipo_vehiculo, v.cert_token FROM vehiculo_propietarios p JOIN vehiculos v ON v.id = p.vehiculo_id
        WHERE p.cliente_id = ? ORDER BY p.hasta IS NOT NULL, p.desde DESC`).all(c.id) as any[];
    const vehiculos = props.map(p => ({
        vehiculo_id: p.vehiculo_id as number, patente: p.patente as string, marca: p.marca as string | null, modelo: p.modelo as string | null, anio: p.anio as number | null, tipo: p.tipo_vehiculo as string | null,
        actual: !p.hasta, desde: p.desde as string, hasta: p.hasta as string | null, cert_token: p.cert_token as string | null,
        // El titular actual ve TODA la historia del dominio; un titular anterior sólo ve la de su período
        historial: p.hasta ? historialVehiculo(p.vehiculo_id, p.desde, p.hasta) : historialVehiculo(p.vehiculo_id),
    }));
    const cfgp = db.prepare('SELECT puntos_minimos_canje m, canje_habilitado h FROM configuracion_puntos WHERE id = 1').get() as { m: number; h: number } | undefined;
    return { cliente: c, puntos, movimientos, vehiculos, canjeMinimo: cfgp?.h ? (cfgp.m || 500) : 0 };
}

export function datosCertificado(token: string) {
    const v = db.prepare('SELECT id, patente, marca, modelo, anio, tipo_vehiculo FROM vehiculos WHERE cert_token = ?').get(token) as any;
    if (!v) return null;
    return { vehiculo: v, historial: historialVehiculo(v.id) };
}

export interface UltimoService { id: number; fecha: string; km: number | null; sucursal: string | null; aceites: { lugar: string; detalle: string }[]; filtros: string[]; otros: string[]; proximo_km: number | null; proximo_fecha: string | null }

/** Detalle del último service terminado de un vehículo (para la página del QR). No incluye observaciones internas ni datos del titular. */
export function ultimoService(vehiculoId: number): UltimoService | null {
    const o = db.prepare(`SELECT o.*, s.nombre sucursal_nombre FROM ordenes_trabajo o LEFT JOIN sucursales s ON s.id = o.sucursal_id
        WHERE o.vehiculo_id = ? AND o.estado = 'terminada' ORDER BY o.fecha DESC, o.id DESC LIMIT 1`).get(vehiculoId) as any;
    if (!o) return null;
    const j = (t: string | null) => { try { return JSON.parse(t || '{}'); } catch { return {}; } };
    const ac = j(o.aceite_utilizado);
    const nombres: Record<string, string> = { motor: 'Aceite de motor', caja: 'Aceite de caja', diferencial: 'Aceite de diferencial' };
    const aceites = Object.keys(nombres).map(k => {
        const a = ac[k] || {};
        const partes = [a.marca, a.densidad, a.litros ? `${String(a.litros).replace('.', ',')} L` : ''].filter(Boolean);
        return partes.length ? { lugar: nombres[k], detalle: partes.join(' · ') } : null;
    }).filter(Boolean) as { lugar: string; detalle: string }[];
    const fl = j(o.filtros_cambiados);
    const fn: Record<string, string> = { aceite: 'Filtro de aceite', aire_motor: 'Filtro de aire', aire_motor_primario: 'Filtro de aire (primario)', aire_motor_secundario: 'Filtro de aire (secundario)', habitaculo: 'Filtro de cabina',
        combustible: 'Filtro de combustible', desecador: 'Filtro secador', trampa_agua: 'Trampa de agua', aceite_transmision: 'Filtro de transmisión', agua: 'Filtro de agua', hidraulico: 'Filtro hidráulico' };
    const filtros = Object.keys(fn).filter(k => String(fl[k] ?? '').trim()).map(k => fn[k]);
    const todos = listaServicios(o);
    const otros = todos.filter(t => !/aceite|filtro|trampa/i.test(t));
    // Si no se cargó detalle de filtros pero sí servicios de filtro, se usan esos nombres
    const filtrosServ = todos.filter(t => /filtro|trampa/i.test(t));
    return { id: o.id, fecha: String(o.fecha).slice(0, 10), km: o.kilometraje, sucursal: o.sucursal_nombre, aceites, filtros: filtros.length ? filtros : filtrosServ, otros, proximo_km: o.proximo_servicio_km, proximo_fecha: o.proximo_servicio_fecha };
}

/** Titular actual del vehículo: sirve para validar el ingreso al portal desde el QR. */
export function titularActual(vehiculoId: number): { cliente_id: number; telefono: string | null } | null {
    const r = db.prepare(`SELECT c.id cliente_id, c.telefono FROM vehiculo_propietarios p JOIN clientes c ON c.id = p.cliente_id
        WHERE p.vehiculo_id = ? AND p.hasta IS NULL ORDER BY p.desde DESC LIMIT 1`).get(vehiculoId) as any;
    if (r) return r;
    const v = db.prepare('SELECT c.id cliente_id, c.telefono FROM vehiculos v JOIN clientes c ON c.id = v.cliente_id WHERE v.id = ?').get(vehiculoId) as any;
    return v ?? null;
}
