'use client';

// Último respaldo: falla en el armado general de la página.
import { useEffect } from 'react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        const vieja = /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported|Importing a module script failed/i.test(`${error?.name} ${error?.message}`);
        try {
            const ult = Number(sessionStorage.getItem('recarga_auto') || 0);
            if (vieja && Date.now() - ult > 60000) { sessionStorage.setItem('recarga_auto', String(Date.now())); window.location.reload(); }
        } catch { /* */ }
    }, [error]);
    return (
        <html lang="es">
            <body style={{ fontFamily: 'system-ui, sans-serif', background: '#0b0f19', color: '#fff', display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', margin: 0, padding: '1rem' }}>
                <div style={{ maxWidth: 480, textAlign: 'center' }}>
                    <h1 style={{ fontSize: '1.4rem' }}>El sistema tuvo un problema</h1>
                    <p style={{ opacity: .7 }}>No se perdió nada de lo guardado. Probá recargar; si sigue igual, avisale a Matías.</p>
                    <button onClick={() => { reset(); window.location.reload(); }} style={{ padding: '.7rem 1.2rem', borderRadius: 10, border: 0, fontSize: '1rem', cursor: 'pointer' }}>Recargar</button>
                </div>
            </body>
        </html>
    );
}
