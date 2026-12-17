/**
 * Retraso de entrada escalonado para listas y grillas (ver utilidad `anim-rise` en index.css).
 * Corto a propósito: 35ms entre elementos y tope de 10, así una lista larga no se siente lenta.
 */
export const stagger = (indice, paso = 35, tope = 10) => ({
  '--d': `${Math.min(indice, tope) * paso}ms`,
});
