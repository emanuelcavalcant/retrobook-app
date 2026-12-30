// Menu de quem tem conta: a barra certa para cada pessoa e os botões escondidos que o resto do site usa para navegar. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const page = read('index.html');
const items = cls => [...page.matchAll(new RegExp(`<button type="button" class="${cls}[^"]*" data-view="(\\w+)"([^>]*)>`, 'g'))].map(([, view, rest]) => ({ view, rest }));
const shown = (cls, off) => items(cls).filter(i => !/ hidden/.test(i.rest) && !i.rest.includes(off)).map(i => i.view);

test('com login: Feed, Clube, Menu, Foco e Perfil; sem login: Início, Estúdio e Sobre no computador, Início, Estúdio e Entrar no celular', () => {
  for (const cls of ['app-nav-item', 'mtb-btn']) {
    assert.deepEqual(shown(cls, 'data-guest-only'), ['feed', 'club', 'menu', 'focus', 'about']);
    assert.deepEqual(shown(cls, 'data-member-only'), cls === 'mtb-btn' ? ['home', 'studio', 'about'] : ['home', 'studio', 'sobre']);
  }
});

test('todo botão clicado pelo código existe, mesmo escondido', () => {
  const views = items('app-nav-item').map(i => i.view), js = readdirSync(new URL('../assets/js/', import.meta.url)).filter(f => f.startsWith('app-')).map(f => read(`assets/js/${f}`)).join('\n');
  for (const [, v] of js.matchAll(/\.app-nav-item\[data-view="(\w+)"\]/g)) assert.ok(views.includes(v), v);
  for (const v of ['books', 'studio', 'club']) assert.ok(views.includes(v), v); // voltar do perfil de outra pessoa (closeOther)
});
