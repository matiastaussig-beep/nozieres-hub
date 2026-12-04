import Link from 'next/link';

export default function NotFound() {
    return (
        <main className="main-container" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <div className="card" style={{ maxWidth: 480, width: '100%', display: 'flex', flexDirection: 'column', gap: '.9rem' }}>
                <h1 style={{ margin: 0, fontSize: '1.4rem' }}>No encontramos esa página</h1>
                <p style={{ margin: 0, color: 'var(--text-muted)' }}>Puede que el enlace sea viejo o que ya no exista.</p>
                <Link href="/" className="btn-primary" style={{ alignSelf: 'flex-start' }}>Ir al inicio</Link>
            </div>
        </main>
    );
}
