// Textos y estilos compartidos por el panel de cobros del superadmin.
export const ESTADOS = {
  activa: { texto: 'Al día', clase: 'bg-success/10 text-success' },
  prueba: { texto: 'En prueba', clase: 'bg-primary/10 text-primary-dark' },
  vencida: { texto: 'Vencida', clase: 'bg-danger/10 text-danger' },
  cancelada: { texto: 'Cancelada', clase: 'bg-sand-100 text-secondary' },
  sin_suscripcion: { texto: 'Sin suscripción', clase: 'bg-sand-100 text-secondary' },
};

export const CONDICIONES_IVA = [
  ['responsable_inscripto', 'Responsable inscripto'],
  ['monotributo', 'Monotributo'],
  ['exento', 'Exento'],
  ['consumidor_final', 'Consumidor final'],
];

// "2026-12-14" -> "14/12/2026" (sin pasar por Date: evita corrimientos de zona horaria).
export const fechaCorta = (iso) => {
  if (!iso) return '-';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
};

export const textoDias = (dias) => {
  if (dias === null || dias === undefined) return '';
  if (dias < 0) return `hace ${-dias} d`;
  if (dias === 0) return 'vence hoy';
  return `en ${dias} d`;
};

export const limiteRepartidores = (max) => (max ? `${max} repartidor${max > 1 ? 'es' : ''}` : 'Repartidores sin límite');
