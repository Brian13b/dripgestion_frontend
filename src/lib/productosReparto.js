export const normalizar = (texto) =>
  String(texto ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

/**
 * Productos a mostrar en una parada. Arriba quedan los del pedido y los que usan un envase que
 * el cliente ya tiene; el resto se oculta salvo que se pida, se busque o tenga cantidad cargada.
 */
export const productosDeLaParada = ({ catalogo, pedidos, envases, movimientos, busqueda, verTodos }) => {
  const activos = catalogo.filter((p) => p.activo);
  const delPedido = new Set(pedidos.flatMap((p) => p.items).map((i) => i.producto_id));
  const enCliente = new Set((envases || []).filter((e) => e.cantidad > 0).map((e) => e.tipo_envase_id));

  const principales = [
    ...activos.filter((p) => delPedido.has(p.id)),
    ...activos.filter((p) => !delPedido.has(p.id) && p.es_retornable && enCliente.has(p.tipo_envase_id)),
  ];
  const resto = activos.filter((p) => !principales.includes(p));
  const todos = [...principales, ...resto];

  const buscado = normalizar(busqueda);
  if (buscado) return { lista: todos.filter((p) => normalizar(p.nombre).includes(buscado)), ocultos: 0 };
  if (verTodos || principales.length === 0) return { lista: todos, ocultos: 0 };

  const cargados = resto.filter((p) => movimientos[p.id]?.entregado || movimientos[p.id]?.devuelto);
  return { lista: [...principales, ...cargados], ocultos: resto.length - cargados.length };
};
