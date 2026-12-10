// Un saldo negativo significa que el cliente devolvió más envases de los registrados.
export const textoEnvases = (cantidad, nombre) =>
  Number(cantidad) < 0 ? `${-cantidad} ${nombre} a favor` : `${cantidad} ${nombre}`;
