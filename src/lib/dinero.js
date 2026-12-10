// Importe con separador de miles. Centavos solo cuando los hay, y siempre con dos cifras.
export const pesos = (n) => {
  const monto = Number(n || 0);
  return `$${monto.toLocaleString('es-AR', { minimumFractionDigits: Number.isInteger(monto) ? 0 : 2, maximumFractionDigits: 2 })}`;
};
