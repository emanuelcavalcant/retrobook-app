// Nome das sagas em português. O catálogo (Hardcover) dá o nome em inglês: primeiro vale a lista abaixo (nomes usados no Brasil);
// fora dela, procura a saga no Wikidata e usa o rótulo em português (pt-br, depois pt). Fica guardado no aparelho.
(() => {
  const KNOWN = {
    'The Hunger Games': 'Jogos Vorazes', 'The Twilight Saga': 'Crepúsculo', 'Twilight': 'Crepúsculo', 'The Lord of the Rings': 'O Senhor dos Anéis',
    'A Song of Ice and Fire': 'As Crônicas de Gelo e Fogo', 'The Chronicles of Narnia': 'As Crônicas de Nárnia', 'Percy Jackson and the Olympians': 'Percy Jackson e os Olimpianos',
    'The Heroes of Olympus': 'Os Heróis do Olimpo', 'The Kane Chronicles': 'As Crônicas dos Kane', 'Magnus Chase and the Gods of Asgard': 'Magnus Chase e os Deuses de Asgard',
    'The Trials of Apollo': 'As Provações de Apolo', 'The Selection': 'A Seleção', 'Divergent': 'Divergente', 'The Mortal Instruments': 'Os Instrumentos Mortais',
    'The Infernal Devices': 'As Peças Infernais', 'The Dark Artifices': 'Os Artifícios das Trevas', 'The Shadowhunter Chronicles': 'Crônicas dos Caçadores de Sombras',
    'A Court of Thorns and Roses': 'Corte de Espinhos e Rosas', 'Crescent City': 'Cidade da Lua Crescente', 'Throne of Glass': 'Trono de Vidro', 'Fifty Shades': 'Cinquenta Tons',
    'Bridgerton': 'Os Bridgertons', 'Bridgertons': 'Os Bridgertons', 'Off-Campus': 'Amores Improváveis', 'Red Queen': 'A Rainha Vermelha', 'The Folk of the Air': 'O Povo do Ar',
    'Shatter Me': 'Estilhaça-me', 'The Inheritance Cycle': 'Ciclo A Herança', 'Dune': 'Duna', 'It Ends with Us': 'É Assim que Acaba', 'Foundation': 'Fundação',
    'Shadow and Bone': 'Sombra e Ossos', 'The Grisha': 'Grishaverso', 'Grishaverse': 'Grishaverso', 'The Kingkiller Chronicle': 'A Crônica do Matador do Rei',
    'The Witcher': 'A Saga do Bruxo Geralt de Rívia', 'The Stormlight Archive': 'Os Relatos da Guerra das Tempestades', 'His Dark Materials': 'Fronteiras do Universo',
    'The Lunar Chronicles': 'As Crônicas Lunares', 'The Dark Tower': 'A Torre Negra', "The Hitchhiker's Guide to the Galaxy": 'O Guia do Mochileiro das Galáxias',
    'A Series of Unfortunate Events': 'Desventuras em Série', 'The Raven Cycle': 'A Saga dos Corvos', 'Once Upon a Broken Heart': 'Era Uma Vez um Coração Partido',
    'The Inheritance Games': 'Jogos de Herança', "A Good Girl's Guide to Murder": 'Manual de Assassinato para Boas Garotas', 'Vampire Academy': 'Academia de Vampiros',
    'The Vampire Diaries': 'Diários do Vampiro', 'Diary of a Wimpy Kid': 'Diário de um Banana', 'Earthsea Cycle': 'Ciclo Terramar', 'The Wheel of Time': 'A Roda do Tempo',
    'The First Law': 'A Primeira Lei', 'Red Rising': 'Fúria Vermelha', 'Daughter of Smoke & Bone': 'Filha da Fumaça e do Osso', 'Mortal Engines': 'Máquinas Mortais',
    "Miss Peregrine's Peculiar Children": 'O Orfanato da Srta. Peregrine para Crianças Peculiares', 'Uglies': 'Feios', 'Anne of Green Gables': 'Anne de Green Gables',
    'Wings of Fire': 'Asas de Fogo', 'We Were Liars': 'Mentirosos'
  };
  const KEY = 'rb_saga_pt';
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
  const pending = new Set();

  window.rbSagaPt = name => KNOWN[name] || cache[name] || name || '';
  // Ao contrário: o nome em inglês de uma saga que está em português (para procurar no catálogo, que é em inglês).
  window.rbSagaEn = name => Object.keys(KNOWN).find(k => KNOWN[k] === name) || Object.keys(cache).find(k => cache[k] === name) || '';

  // Procura no Wikidata as sagas que ainda não têm nome em português; chama `done` se achou alguma nova.
  window.rbSagaPtFill = async (names, done) => {
    const todo = [...new Set(names)].filter(n => n && !KNOWN[n] && !(n in cache) && !pending.has(n)).slice(0, 15); // shortcut: 15 sagas por vez
    if (!todo.length) return;
    todo.forEach(n => pending.add(n));
    const wd = q => fetch(`https://www.wikidata.org/w/api.php?format=json&origin=*&${q}`).then(r => r.json());
    const SERIES = /series|saga|trilogy|tetralogy|cycle|sequence|s[ée]rie|trilogia/i;
    const ids = await Promise.all(todo.map(n => wd(`action=wbsearchentities&type=item&limit=6&language=en&uselang=en&search=${encodeURIComponent(n)}`)
      .then(d => (d.search || []).find(x => SERIES.test(x.description || '') && (x.label || '').toLowerCase() === n.toLowerCase())?.id || '')
      .catch(() => undefined)));
    const found = ids.filter(Boolean);
    const ents = found.length ? (await wd(`action=wbgetentities&props=labels&languages=pt-br|pt&ids=${found.join('|')}`).catch(() => ({}))).entities || {} : {};
    let changed = false;
    todo.forEach((n, i) => {
      pending.delete(n);
      if (ids[i] === undefined) return; // falha de rede: tenta de novo outra vez
      const l = ids[i] && (ents[ids[i]]?.labels?.['pt-br']?.value || ents[ids[i]]?.labels?.pt?.value) || '';
      cache[n] = l && l.toLowerCase() !== n.toLowerCase() ? l : '';
      if (cache[n]) changed = true;
    });
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch {}
    if (changed && done) done();
  };
})();
