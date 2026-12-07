// Etapa 14: casa no celular (câmera fixa por parada, setas, perfil leve). Contrato estático, sem navegador.
// O comportamento real (setas, pose estável, sensores, laço parado, tamanhos, Firefox) está em
// tests/casa-mobile-browser.mjs; a medida antes × depois em tests/casa-mobile-medida.mjs.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const ler = c => readFileSync(c, 'utf8')
const config = ler('public/casa/js/config.js')
const main = ler('public/casa/js/main.js')
const corredor = ler('public/casa/js/corredor.js')
const css = ler('public/casa/css/estilo.css')

test('modo toque: uma regra só, pela forma de interação (não por User-Agent nem largura)', () => {
  // etapa 15: consultas registradas para o diagnóstico; o modo exige as duas
  assert.match(config, /mq\('\(hover: none\)'\)/); assert.match(config, /mq\('\(pointer: coarse\)'\)/)
  assert.match(config, /return Bau\.consultas\['hover: none'\] === true && Bau\.consultas\['pointer: coarse'\] === true;/)
  // escolha explícita (Ajuda) só quando embutida no site, e só os dois valores
  assert.match(config, /if \(Bau\.embutida && \(escolha === 'toque' \|\| escolha === 'computador'\)\)/)
  assert.doesNotMatch(config + main, /localStorage|sessionStorage|document\.cookie/)
  assert.doesNotMatch(config + main + corredor, /navigator\.userAgent|\buserAgent\b/)
  assert.match(config, /Bau\.leve = Bau\.modoToque/)
  // o modo é lido uma vez; nenhum outro arquivo da casa refaz a consulta de mídia
  for (const f of ['main.js', 'corredor.js', 'jardim.js', 'planta.js', 'easter-eggs.js']) {
    assert.doesNotMatch(ler(join('public/casa/js', f)), /pointer: coarse/, f)
  }
})

test('no toque, nenhum ouvinte que mexa na câmera: orientação, ponteiro, roda e arraste', () => {
  for (const tipo of ['pointermove', 'deviceorientation', 'wheel']) {
    assert.match(main, new RegExp(`if \\(!TOQUE\\) window\\.addEventListener\\('${tipo}'`), tipo)
  }
  assert.match(main, /if \(!TOQUE\) \{\s*window\.addEventListener\('touchstart'/)
  assert.match(corredor, /function olhar\(nx, ny\) \{ if \(TOQUE\) return;/)
  assert.match(corredor, /function girar\(\) \{ if \(TOQUE\) return;/)
  assert.match(corredor, /function andar\(delta\) \{[^}]*if \(TOQUE\) return;/)
})

test('perfil leve: efeitos de tela inteira desligados só no celular; sem bloqueio de gestos da página', () => {
  assert.match(config, /if \(Bau\.leve\) \{ const grao = document\.getElementById\('grao'\); if \(grao\) grao\.remove\(\); \}/)
  assert.match(css, /html\.casa-leve #palco \{ filter: none;/)
  assert.match(css, /html\.casa-leve \.carta-holo \{ display: none; \}/)
  assert.match(css, /#palco \{ position: fixed; inset: 0; overflow: hidden; background: var\(--breu-2\); filter: brightness\(var\(--brilho\)\) contrast\(1\.05\); \}/, 'computador mantém o filtro')
  assert.doesNotMatch(css, /touch-action:\s*none/)
  // as setas do toque não valem fora da casa
  assert.doesNotMatch(ler('src/style.css') + ler('src/album.css'), /casa-toque/)
})

// Dimensões de um WebP (cabeçalhos VP8, VP8L e VP8X).
function dimensoesWebp(arquivo) {
  const b = readFileSync(arquivo)
  const tipo = b.toString('ascii', 12, 16)
  if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
  if (tipo === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1] }
  if (tipo === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
  throw Error(`WebP desconhecido: ${arquivo}`)
}

test('texturas leves: metade das dimensões das originais, geradas do desenho pelo script reproduzível', () => {
  const pasta = 'public/casa/img/texturas'
  for (const nome of ['chao', 'lambri', 'estampa-saguao', 'estampa-brasil', 'estampa-japao', 'estampa-china', 'estampa-india', 'estampa-filipinas']) {
    const leve = join(pasta, `${nome}-leve.webp`), original = join(pasta, `${nome}.webp`)
    assert.ok(existsSync(leve) && statSync(leve).size > 500, leve)
    assert.ok(existsSync(original), 'original do computador preservada')
    const [w, h] = dimensoesWebp(original), [wl, hl] = dimensoesWebp(leve)
    assert.deepEqual([wl, hl], [Math.round(w / 2), Math.round(h / 2)], `${leve}: ${wl}×${hl} (original ${w}×${h})`)
    assert.ok(statSync(leve).size < statSync(original).size, `${leve} menor que a original em bytes`)
  }
  // exibidas no tamanho das originais
  assert.match(css, /\.estampa \{[^}]*background-size: 480px 900px/)
  assert.match(css, /\.chao-pedaco \{[^}]*background-size: 1440px 2048px/)
  assert.match(css, /html\.casa-leve \.parede \.lambri \{ background-size: 960px 290px; \}/)
  assert.ok(existsSync('scripts/gerar-texturas-leves.mjs'))
  assert.match(ler('scripts/gerar-texturas-leves.mjs'), /procedural/, 'gera do desenho, não recomprime os WebP')
  assert.match(ler('public/casa/js/texturas.js'), /Bau\.leve === true \? '-leve' : ''/)
})

test('setas com nomes acessíveis e limites explícitos do perfil leve', () => {
  const html = ler('public/casa/index.html')
  assert.match(html, /id="btn-ant" class="btn-quadrado" aria-label="Carta anterior"/)
  assert.match(html, /id="btn-prox" class="btn-quadrado" aria-label="Próxima carta"/)
  assert.match(corredor, /const CACHE_TRECHOS = TOQUE \? 2 : 4;/)
  assert.match(corredor, /CARREGAR_FRENTE = TOQUE \? 1700 : 2800/)
})

test('versão do build gravada no artefato e escolha de modo só na memória do site', () => {
  const vite = ler('vite.config.ts')
  assert.match(vite, /writeFileSync\(join\(saida, 'versao\.json'\)/)
  assert.match(vite, /versaoDoBuild\(mode\)\] : \[react\(\), versaoDoBuild\(mode\)\]/, 'nos dois builds')
  const app = ler('src/App.tsx')
  assert.match(app, /const modoCasa = useRef<ModoCasa \| null>\(null\)/)
  assert.match(app, /modo === 'toque' \|\| modo === 'computador' \? modo : null/)
  const html = ler('public/casa/index.html')
  assert.match(html, /id="btn-ajuda"[^>]*aria-label="Ajuda e diagnóstico da casa"/)
  assert.match(html, /id="ajuda" role="dialog" aria-modal="true"/)
})
