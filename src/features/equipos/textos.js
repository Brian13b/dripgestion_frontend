import { pesos } from '../../lib/dinero';

export const ESTADOS = { deposito: 'En depósito', cliente: 'En un cliente', reparacion: 'En reparación', baja: 'De baja' };

export const textoCuota = (cuota) => (cuota > 0 ? `${pesos(cuota)}/mes` : 'Prestado');

/** "Heladera · H-001" */
export const nombreEquipo = (e) => [e.descripcion, e.codigo].filter(Boolean).join(' · ');

/** "2026-12" → "diciembre" */
export const mesDe = (periodo) => new Date(`${periodo}-15T12:00:00`).toLocaleDateString('es-AR', { month: 'long' });
