const { test, expect } = require('bun:test');
const L = require('../src/logica.js');

// Marcas reales del capítulo 3 de "Doc" (T1), en milisegundos.
const CAP3 = [
  { id: 'Show', category: 'plot', startTime: 28400, endTime: 2491880, skippable: false },
  { id: 'OpeningCredits', category: 'extra', startTime: 0, endTime: 28360, skippable: true },
  { id: 'ColdOpen', category: 'extra', startTime: 134560, endTime: 146000, skippable: true },
  { id: 'ClosingCredits', category: 'extra', startTime: 2491920, endTime: 2517000, skippable: false },
];
const tramos = L.normalizarTramos(CAP3);

test('salta el tramo saltable al entrar en él reproduciendo', () => {
  const tr = L.tramoASaltar(tramos, 134.8, new Set());
  expect(tr.id).toBe('ColdOpen');
  expect(tr.fin).toBe(146);
});

test('no salta si el usuario busca a mitad del tramo', () => {
  expect(L.tramoASaltar(tramos, 140, new Set())).toBeNull();
});

test('cada tramo se salta una sola vez por capítulo', () => {
  const saltados = new Set();
  saltados.add(L.claveTramo(L.tramoASaltar(tramos, 134.6, saltados)));
  expect(L.tramoASaltar(tramos, 134.6, saltados)).toBeNull();
});

test('salta los créditos iniciales si el capítulo empieza en 0', () => {
  expect(L.tramoASaltar(tramos, 0, new Set()).id).toBe('OpeningCredits');
});

test('no salta tramos que Movistar no marca como saltables', () => {
  expect(L.tramoASaltar(tramos, 2492, new Set())).toBeNull();
  expect(L.tramoASaltar(tramos, 28.5, new Set())).toBeNull();
});

test('detecta los créditos finales', () => {
  expect(L.enCreditos(tramos, 2491.9)).toBe(false);
  expect(L.enCreditos(tramos, 2492)).toBe(true);
  expect(L.enCreditos(tramos, 2517)).toBe(false);
});

test('marcas ausentes o rotas no dan tramos', () => {
  expect(L.normalizarTramos(false)).toEqual([]);
  expect(L.normalizarTramos(undefined)).toEqual([]);
  expect(L.normalizarTramos([null, { id: 'X', startTime: 5000, endTime: 5000 }, { id: 'Y', startTime: 'a', endTime: 9 }])).toEqual([]);
  expect(L.enCreditos([], 100)).toBe(false);
});

test('ciclo de subtítulos pasa por "no" tras el último', () => {
  expect(L.siguienteEnCiclo(3, -1, true)).toBe(0);
  expect(L.siguienteEnCiclo(3, 1, true)).toBe(2);
  expect(L.siguienteEnCiclo(3, 2, true)).toBe(-1);
});

test('ciclo de audio vuelve al primero', () => {
  expect(L.siguienteEnCiclo(2, 1, false)).toBe(0);
  expect(L.siguienteEnCiclo(2, -1, false)).toBe(0);
  expect(L.siguienteEnCiclo(0, -1, false)).toBe(-1);
});
