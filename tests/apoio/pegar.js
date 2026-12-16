// Pega funções do site (assets/js) sem mudar o código dele: acha "function nome(...) { ... }" no arquivo e roda à parte.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function trecho(src, nome) {
  const ini = src.indexOf(`function ${nome}(`);
  if (ini < 0) throw new Error(`Função ${nome} não encontrada: ela mudou de nome ou de arquivo?`);
  let i = src.indexOf('(', ini), nivel = 0;
  for (; i < src.length; i++) { if (src[i] === '(') nivel++; else if (src[i] === ')' && --nivel === 0) break; }
  i = src.indexOf('{', i); nivel = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') nivel++;
    else if (src[j] === '}' && --nivel === 0) return src.slice(ini, j + 1);
  }
  throw new Error(`Fim da função ${nome} não encontrado.`);
}

export function pegar(arquivo, nomes) {
  const src = readFileSync(new URL(`../../assets/js/${arquivo}`, import.meta.url), 'utf8');
  const codigo = nomes.map(n => trecho(src, n)).join('\n') + `\n({ ${nomes.join(', ')} })`;
  return vm.runInNewContext(codigo, { Intl, Date });
}
