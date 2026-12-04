'use client';
import { useEffect } from 'react';

// Pantalla de respaldo: si algo falla al guardar o al abrir una página, nunca queda en blanco.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error(error);
        // Si el navegador quedó con una versión vieja del sistema (después de una actualización), se recarga una sola vez.
        const vieja = /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported|Importing a module script failed/i.test(`${error?.name} ${error?.message}`);
        try {
            const ult = Number(sessionStorage.getItem('recarga_auto') || 0);
            if (vieja && Date.now() - ult > 60000) { sessionStorage.setItem('recarga_auto', String(Date.now())); window.location.reload(); }
        } catch { /* */ }
    }, [error]);
    return (
        <main className="main-container" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <div className="card" style={{ maxWidth: 520, width: '100%', display: 'flex', flexDirection: 'column', gap: '.9rem' }}>
                <h1 style={{ margin: 0, fontSize: '1.4rem' }}>No se pudo completar la acción</h1>
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>No se perdió nada de lo ya guardado. Puede ser por alguna de estas razones:</p>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-muted)', fontSize: '.95rem', lineHeight: 1.6 }}>
                    <li>Falta completar un dato obligatorio (vehículo, sucursal, causa).</li>
                    <li>La sesión venció: volvé a iniciar sesión.</li>
                    <li>El sistema se actualizó recién: recargá la página.</li>
                </ul>
                <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn-primary" onClick={() => window.history.back()}>Volver y revisar lo cargado</button>
                    <button type="button" className="btn-primary" style={{ background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)' }} onClick={() => reset()}>Reintentar</button>
                    <a href="/" className="btn-primary" style={{ background: 'var(--glass-bg)', color: 'white', border: '1px solid var(--glass-border)' }}>Ir al inicio</a>
                </div>
            </div>
        </main>
    );
}
