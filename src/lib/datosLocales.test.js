// Se corre con:  node --test src/lib/
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { borrarCacheApi, registrarUsuario } from './datosLocales.js';

let guardado;
let cachesBorradas;

beforeEach(() => {
  guardado = new Map();
  cachesBorradas = [];
  globalThis.localStorage = {
    getItem: (k) => guardado.get(k) ?? null,
    setItem: (k, v) => guardado.set(k, String(v)),
    removeItem: (k) => guardado.delete(k),
    key: (i) => [...guardado.keys()][i] ?? null,
    get length() { return guardado.size; },
  };
  globalThis.caches = { delete: async (nombre) => { cachesBorradas.push(nombre); return true; } };
});

test('borra las respuestas de la API guardadas por la app instalada', async () => {
  await borrarCacheApi();
  assert.deepEqual(cachesBorradas, ['dripgestion-api-cache']);
});

test('sin Cache Storage (http o navegador viejo) no falla', async () => {
  delete globalThis.caches;
  await borrarCacheApi();
});

test('si entra otra persona se borran los recorridos a medias, y nada más', () => {
  registrarUsuario(1);
  localStorage.setItem('t_3_viaje_activo', '{}');
  localStorage.setItem('t_default_viaje_activo', '{}');
  localStorage.setItem('otra_cosa', 'x');
  registrarUsuario(2);
  assert.deepEqual([...guardado.keys()].sort(), ['otra_cosa', 'ultimo_usuario']);
});

test('la misma persona conserva su recorrido al volver a entrar', () => {
  registrarUsuario(1);
  localStorage.setItem('t_3_viaje_activo', '{}');
  registrarUsuario(1);
  assert.equal(localStorage.getItem('t_3_viaje_activo'), '{}');
});

test('la primera vez no borra nada: puede haber un recorrido en curso de antes de actualizar', () => {
  localStorage.setItem('t_3_viaje_activo', '{}');
  registrarUsuario(1);
  assert.equal(localStorage.getItem('t_3_viaje_activo'), '{}');
});
