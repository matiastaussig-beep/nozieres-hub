import { getOrdenById, getVehiculos } from '@/lib/actions';
import { completarOrdenAction } from '@/lib/taller-actions';
import { tecnicosActivos } from '@/lib/queries';
import { requireSesion, puedeVerSucursal } from '@/lib/auth';
import OrdenForm from '@/components/OrdenForm';
import PresupuestoVisor from '@/components/PresupuestoVisor';
import { listarArchivos } from '@/lib/files';
import { leerBorradorOrden } from '@/lib/borradores';
import { notFound, redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function CompletarOrdenPage({ params }: { params: Promise<{ id: string }> }) {
    const ses = await requireSesion('ordenes.abrir');
    const ordenId = parseInt((await params).id);
    if (isNaN(ordenId)) notFound();
    const [orden, vehiculos] = await Promise.all([getOrdenById(ordenId), getVehiculos()]);
    if (!orden || !puedeVerSucursal(ses, orden.sucursal_id)) notFound();
    if (orden.estado !== 'en_proceso') redirect(`/ordenes/${ordenId}`);
    const pdfs = listarArchivos({ ordenId }).filter(a => a.categoria === 'presupuesto_pdf').map(a => ({ id: a.id, nombre: a.nombre || 'presupuesto.pdf' }));
    const onSubmit = completarOrdenAction.bind(null, ordenId);
    return (
        <main className="main-container" style={{ alignItems: 'flex-start', justifyContent: 'flex-start' }}>
            <div className="page-header" style={{ width: '100%' }}>
                <div>
                    <h1 className="page-title">Completar y terminar orden #{String(ordenId).padStart(4, '0')}</h1>
                    <p className="app-subtitle" style={{ marginBottom: 0 }}>La orden ya está abierta y el cliente ya fue avisado. Cargá servicios, aceites, filtros y las fotos del vehículo. Al guardar, la orden queda terminada y se le avisa al cliente.</p>
                </div>
            </div>
            <div className={`completar-layout${pdfs.length ? ' con-pdf' : ''}`}>
                {pdfs.length > 0 && <PresupuestoVisor pdfs={pdfs} />}
                <div className="hero-glass completar-form" style={{ width: '100%', textAlign: 'left', padding: '2rem' }}>
                    {pdfs.length === 0 && <p style={{ fontSize: '.85rem', color: 'var(--text-muted)', marginTop: 0 }}>Esta orden no tiene presupuesto adjunto. Si lo necesitás a la vista, adjuntalo abajo en "Presupuesto en PDF" y se verá al guardar.</p>}
                    <OrdenForm vehiculos={vehiculos} onSubmit={onSubmit} initialData={orden as any} sucursalId={orden.sucursal_id} tecnicos={tecnicosActivos()} completar borradorServidor={leerBorradorOrden(ordenId, 'completar')} />
                </div>
            </div>
        </main>
    );
}
