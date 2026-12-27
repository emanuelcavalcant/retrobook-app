// Capa pelo nome no Goodreads: só o mesmo livro serve, e um bloqueio de lá não fica guardado. Roda com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pickCover, onRequestGet } from '../functions/api/cover.js';

const b = (title, name, id) => ({ title, author: { name }, imageUrl: id ? `https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/1i/${id}._SX50_.jpg` : 'https://s.gr-assets.com/assets/nophoto/book/111x148._SX50_.png' });
const id = url => Number(/(\d+)\.jpg$/.exec(url)?.[1]) || 0;

test('escolhe o mesmo livro, volume e autor', () => {
  const casos = [
    [[b('Resenha da obra “Torto Arado” de Itamar Vieira Júnior', 'Resenhista do Brasil', 1), b('Torto arado: Romance em quadrinhos: Vol. 01', 'Itamar Vieira Junior', 2), b('Torto Arado', 'Itamar Vieira Junior', 3)], 'Torto Arado', 'Itamar Vieira Junior', 3],
    [[b('Ataque dos Titãs: Antes da Queda, Vol. 12', 'Hajime Isayama', 1), b('Ataque dos Titãs, Vol. 12', 'Hajime Isayama', 2)], 'Ataque dos Titãs #12', 'Hajime Isayama', 2],
    [[b('Ataque dos Titãs, Vol. 1', 'Hajime Isayama', 1)], 'Ataque dos Titãs #12', 'Hajime Isayama', 0],
    [[b('約束のネバーランド 15 [Yakusoku no Neverland 15]', 'Kaiu Shirai', 1)], 'Yakusoku no Neverland #15', 'Kaiu Shirai, Posuka Demizu', 1],
    [[b('O Jardim do Viúvo: (Livro Único) (Portuguese Edition)', 'Helena Lopes', 1)], 'O Jardim Do Viúvo', 'Helena Lopes', 1],
    [[b('Horas Escuras', 'Moura, Leander', 1)], 'Horas Escuras', 'Leander Moura, Cristal Moura', 1],
    [[b('Se houver amanhã / Nada dura para sempre', 'Sidney Sheldon', 1)], 'Se Houver Amanhã', 'Sidney Sheldon', 0],
    [[b('Insonho', 'Outra Pessoa', 1), b('Insonho', 'Leander Moura', 0)], 'Insonho', 'Leander Moura', 0],
    [{ erro: 1 }, 'Insonho', '', 0],
  ];
  for (const [lista, titulo, autor, certo] of casos) assert.equal(id(pickCover(lista, titulo, autor)), certo, titulo);
});

test('bloqueio vira 503 sem cache; "não achou" vira 404 guardado', async t => {
  const guardado = new Map(); globalThis.caches = { default: { match: async k => guardado.get(k.url)?.clone(), put: async (k, r) => { guardado.set(k.url, r); } } };
  let resposta; t.mock.method(globalThis, 'fetch', async () => resposta());
  const pede = q => onRequestGet({ request: new Request(`http://x/api/cover?${q}`) });
  for (const q of ['isbn=9788535914849', 'title=Insonho&author=Leander+Moura']) {
    for (const s of [403, 429, 202, 503]) { resposta = () => new Response('', { status: s }); assert.equal((await pede(q)).status, 503); }
    resposta = () => { throw new Error('demorou'); }; assert.equal((await pede(q)).status, 503); assert.equal(guardado.size, 0);
    resposta = () => new Response('[]', { status: 200 }); assert.equal((await pede(q)).status, 404); assert.equal(guardado.size, 1); guardado.clear();
  }
});

test('fontes de reserva: só o mesmo volume', () => {
  const src = readFileSync(new URL('../assets/js/app-1.js', import.meta.url), 'utf8');
  const sameVolume = new Function(`${/const sameVolume = .*/.exec(src)[0]} return sameVolume;`)();
  for (const [achado, livro, certo] of [['Love Hina', 'Love Hina #20', false], ['Love Hina, Vol. 2', 'Love Hina #20', false], ['Love Hina, Vol. 2', 'Love Hina #02', true], ['1984', '1984', true], ['After School', 'After School', true]]) assert.equal(sameVolume(achado, livro), certo, `${achado} / ${livro}`);
});
