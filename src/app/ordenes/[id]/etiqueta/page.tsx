import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import db from '@/lib/db';
import { requireSesion, puedeVerSucursal } from '@/lib/auth';
import { tokenCertificado, baseUrl as appUrl } from '@/lib/mensajes';
import { fechaCorta } from '@/lib/tiempo';
import PrintButtons from '@/components/PrintButtons';

export const dynamic = 'force-dynamic';

/** Etiqueta de 50 x 30 mm para pegar en el parabrisas: QR único (último service + entrada al portal) y próximo service. */
export default async function Etiqueta({ params }: { params: Promise<{ id: string }> }) {
    const ses = await requireSesion('ordenes.ver');
    const { id } = await params;
    const o = db.prepare(`SELECT o.id, o.fecha, o.kilometraje, o.proximo_servicio_km, o.proximo_servicio_fecha, o.sucursal_id, o.vehiculo_id, v.patente
        FROM ordenes_trabajo o JOIN vehiculos v ON v.id = o.vehiculo_id WHERE o.id = ?`).get(Number(id)) as any;
    if (!o || !puedeVerSucursal(ses, o.sucursal_id)) notFound();
    const h = await headers();
    const host = h.get('host');
    const proto = host?.includes('localhost') || host?.includes('127.0.0.1') ? 'http' : 'https';
    const base = appUrl() || `${proto}://${host}`;
    const qr = await QRCode.toDataURL(`${base}/v/${tokenCertificado(o.vehiculo_id)}`, { margin: 0, width: 300, errorCorrectionLevel: 'M' });
    return (
        <div className="etq-wrap">
            <style>{`
                @page { size: 50mm 30mm; margin: 0; }
                .etq-wrap { font-family: Arial, Helvetica, sans-serif; color: #000; }
                .etq { width: 50mm; height: 30mm; box-sizing: border-box; padding: 1.8mm; display: flex; gap: 1.8mm; background: #fff; color: #000; overflow: hidden; }
                .etq img.qr { width: 21mm; height: 21mm; flex: none; align-self: center; }
                .etq .t { display: flex; flex-direction: column; justify-content: space-between; min-width: 0; flex: 1; line-height: 1.1; }
                .etq .m { font-size: 5.6pt; letter-spacing: .25mm; font-weight: 700; }
                .etq .l { font-size: 5pt; text-transform: uppercase; }
                .etq .k { font-size: 11pt; font-weight: 800; }
                .etq .f { font-size: 6pt; }
                .etq .p { font-size: 8.5pt; font-weight: 800; letter-spacing: .3mm; border-top: .2mm solid #000; padding-top: .8mm; }
                .etq .s { font-size: 4.6pt; text-align: center; }
                @media screen { .etq-wrap { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 2rem; } .etq { border: 1px dashed #888; transform: scale(3); transform-origin: top center; margin-bottom: 70mm; } }
                @media print { body { margin: 0; background: #fff !important; } .no-print { display: none !important; } }
            `}</style>
            <div className="no-print" style={{ color: '#e5e7eb', textAlign: 'center', maxWidth: 520 }}>
                <h1 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Etiqueta para el parabrisas · 50×30 mm</h1>
                <p style={{ fontSize: '.85rem', color: '#9ca3af' }}>Al imprimir, elegí la impresora de etiquetas, tamaño 50×30 mm, sin márgenes y escala 100 %.</p>
            </div>
            <div className="etq">
                <img className="qr" src={qr} alt="QR del vehículo" />
                <div className="t">
                    <div className="m">NOZIERES LUBRICANTES</div>
                    <div>
                        <div className="l">Próximo service</div>
                        <div className="k">{o.proximo_servicio_km ? `${Number(o.proximo_servicio_km).toLocaleString('es-AR')} km` : '—'}</div>
                        {o.proximo_servicio_fecha && <div className="f">o antes del {fechaCorta(o.proximo_servicio_fecha)}</div>}
                    </div>
                    <div className="p">{o.patente}</div>
                    <div className="s">{fechaCorta(o.fecha)}{o.kilometraje ? ` · ${Number(o.kilometraje).toLocaleString('es-AR')} km` : ''} · Escaneá tu service</div>
                </div>
            </div>
            <PrintButtons />
        </div>
    );
}
