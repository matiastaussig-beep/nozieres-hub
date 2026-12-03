'use client';

/** Botón que pide confirmación antes de enviar el formulario (para acciones que no se pueden deshacer). */
export default function BotonRechazar({ texto = 'Rechazar', pregunta = '¿Rechazar este turno? Se elimina de la agenda.', chico = false }: { texto?: string; pregunta?: string; chico?: boolean }) {
    return (
        <button type="submit" className="btn-primary"
            onClick={e => { if (!window.confirm(pregunta)) e.preventDefault(); }}
            style={{ padding: chico ? '.25rem .6rem' : undefined, fontSize: chico ? '.78rem' : undefined, background: 'rgba(239,68,68,.12)', color: '#f87171', border: '1px solid rgba(239,68,68,.3)' }}>
            {texto}
        </button>
    );
}
