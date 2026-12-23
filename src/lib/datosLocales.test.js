// Se corre con:  node --test src/lib/
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { borrarCacheApi, registrarUsuario, soltarAvisos } from './datosLocales.js';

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

const conNavegador = (serviceWorker) =>
  Object.defineProperty(globalThis, 'navigator', { value: { serviceWorker }, configurable: true });

test('soltar los avisos da de baja la suscripción del dispositivo', async () => {
  let dadoDeBaja = false;
  const suscripcion = { unsubscribe: async () => { dadoDeBaja = true; } };
  conNavegador({ getRegistration: async () => ({ pushManager: { getSubscription: async () => suscripcion } }) });
  await soltarAvisos();
  assert.equal(dadoDeBaja, true);
});

test('soltar los avisos no falla sin service worker ni si el navegador da error', async () => {
  conNavegador(undefined);
  await soltarAvisos();
  conNavegador({ getRegistration: async () => { throw new Error('bloqueado'); } });
  await soltarAvisos();
});

test('si entra otra persona se sueltan los avisos; la misma persona los conserva', async () => {
  let bajas = 0;
  const suscripcion = { unsubscribe: async () => { bajas += 1; } };
  conNavegador({ getRegistration: async () => ({ pushManager: { getSubscription: async () => suscripcion } }) });
  await registrarUsuario(1);
  await registrarUsuario(1);
  assert.equal(bajas, 0);
  await registrarUsuario(2);
  assert.equal(bajas, 1);
});
