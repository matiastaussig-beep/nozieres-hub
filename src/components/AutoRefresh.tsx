'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

// Actualiza los datos de la pantalla sola, sin recargar la página.
// Solo se usa en pantallas de lectura (agenda, órdenes, mensajes, inicio), nunca en formularios.
export default function AutoRefresh({ segundos = 30 }: { segundos?: number }) {
    const router = useRouter();
    const [hora, setHora] = useState('');
    const ultimo = useRef(0);

    useEffect(() => {
        const ahora = () => new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
        setHora(ahora());
        ultimo.current = Date.now();

        const escribiendo = () => {
            const el = document.activeElement as HTMLElement | null;
            if (!el) return false;
            const tag = el.tagName;
            return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
        };
        const refrescar = () => {
            if (document.hidden || escribiendo()) return;
            router.refresh();
            ultimo.current = Date.now();
            setHora(ahora());
        };
        const timer = setInterval(refrescar, segundos * 1000);
        const alVolver = () => {
            if (!document.hidden && Date.now() - ultimo.current > 10000) refrescar();
        };
        document.addEventListener('visibilitychange', alVolver);
        window.addEventListener('focus', alVolver);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', alVolver);
            window.removeEventListener('focus', alVolver);
        };
    }, [router, segundos]);

    return (
        <div className="no-print" style={{ position: 'fixed', right: 10, bottom: 8, fontSize: '0.7rem', color: 'var(--text-muted)', opacity: 0.7, pointerEvents: 'none', zIndex: 5 }}>
            Se actualiza sola · {hora}
        </div>
    );
}
