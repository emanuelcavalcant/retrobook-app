// Entrada (sem login): abre clara e laranja, não herda as cores da conta que saiu e nunca mostra conquista secreta. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const page = read('index.html'), tema = page.match(/<script>\s*\/\/ Aplica o tema[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, '');
const abre = ({ cookie = '', salvo = {}, visita } = {}) => {
  const a = {}, el = { setAttribute: (k, v) => { a[k] = v; }, removeAttribute: k => { delete a[k]; } };
  vm.runInNewContext(tema, { window: { matchMedia: () => ({ matches: true }), rbVisitTheme: visita }, document: { cookie, documentElement: el, querySelector: () => null }, localStorage: { getItem: k => salvo[k] ?? null } });
  return [a['data-theme'], a['data-accent'], a['data-palette']];
};

test('aparelho no modo escuro: visitante vê claro e laranja, quem tem conta continua como estava', () => {
  assert.deepEqual(abre(), ['light', 'laranja', undefined]);
  assert.deepEqual(abre({ cookie: 'x=1; rb_in=1' }), ['dark', undefined, undefined]);
  assert.deepEqual(abre({ cookie: 'rb_in=1', salvo: { rb_theme: 'light', rb_accent: 'azul' } }), ['light', 'azul', undefined]);
});

test('visitante: cores da conta que saiu não ficam; as que ele escolheu, sim; perfil visitado usa as do dono', () => {
  const conta = { rb_theme: 'dark', rb_accent: 'azul', rb_palette: 'suave' };
  assert.deepEqual(abre({ salvo: conta }), ['light', 'laranja', undefined]);
  assert.deepEqual(abre({ salvo: { ...conta, rb_visita: '1' } }), ['dark', 'azul', 'suave']);
  assert.deepEqual(abre({ visita: { theme: 'dark', accent: 'rosa', palette: '' } }), ['dark', 'rosa', undefined]);
  assert.deepEqual(abre({ visita: { theme: 'auto', accent: '', palette: '' } }), ['light', undefined, undefined]);
});

test('entrada: capas existem e nenhuma carta é secreta', () => {
  const home = page.slice(page.indexOf('id="viewHome"'), page.indexOf('VIEW 2: ESTÚDIO')), sec = read('assets/js/app-9.js').match(/const SEC = \{[\s\S]*?\n\};/)[0];
  for (const [, src] of home.matchAll(/src="(\/assets\/[^"]+)"/g)) assert.ok(existsSync(new URL(`..${src}`, import.meta.url)), src);
  const cartas = [...home.matchAll(/data-carta="(\w+),\d"/g)].map(m => m[1]); assert.equal(cartas.length, 3);
  for (const c of cartas) assert.ok(!new RegExp(`\\b${c}:`).test(sec), c);
});
