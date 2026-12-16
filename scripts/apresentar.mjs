// npm run apresentar — modo de apresentação, sem conta, API, banco, SMTP ou Docker.
//  1. confere se a porta está livre (padrão 5176; outra: BAU_APRESENTACAO_PORTA=5177). Ocupada → avisa e para;
//     nenhum processo de outra aplicação é encerrado;
//  2. gera/confere o QR para impressão (IMPRESSAO/);
//  3. compila a versão da apresentação (dist-apresentacao/; o build normal em dist/ não é tocado);
//  4. serve esse build em http://localhost:<porta> (vite preview, sem proxy para a API).
// Ctrl+C encerra só o servidor iniciado aqui.
import { spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PORTA = Number(process.env.BAU_APRESENTACAO_PORTA || 5176)
const windows = process.platform === 'win32'

if (!Number.isInteger(PORTA) || PORTA < 1024 || PORTA > 65535) {
  console.error(`BAU_APRESENTACAO_PORTA inválida: ${process.env.BAU_APRESENTACAO_PORTA}`)
  process.exit(1)
}

// Livre em 127.0.0.1 e em ::1 (localhost pode resolver para qualquer um).
function portaLivre(host) {
  return new Promise(ok => {
    const teste = createServer()
    teste.once('error', erro => ok(erro.code === 'EADDRNOTAVAIL' || erro.code === 'EAFNOSUPPORT'))
    teste.listen({ port: PORTA, host, exclusive: true }, () => teste.close(() => ok(true)))
  })
}
async function exigirPortaLivre() {
  if ((await portaLivre('127.0.0.1')) && (await portaLivre('::1'))) return
  console.error(`\nA porta ${PORTA} já está em uso por outro programa. Nada foi encerrado.`)
  console.error(`Feche esse programa ou use outra porta, por exemplo:  BAU_APRESENTACAO_PORTA=5177 npm run apresentar`)
  if (windows) console.error(`No PowerShell:  $env:BAU_APRESENTACAO_PORTA=5177; npm run apresentar`)
  process.exit(1)
}

function etapa(titulo, comando, argumentos) {
  console.log(`\n▸ ${titulo}`)
  const r = spawnSync(comando, argumentos, { cwd: RAIZ, stdio: 'inherit', shell: windows && comando === 'npm' })
  if (r.status !== 0) {
    console.error(`\nFalhou: ${titulo}. A apresentação não foi iniciada.`)
    process.exit(r.status ?? 1)
  }
}

await exigirPortaLivre()
etapa('QR para impressão (IMPRESSAO/)', process.execPath, [join(RAIZ, 'scripts/gerar-qr-apresentacao.mjs')])
etapa('Compilando a versão da apresentação (dist-apresentacao/)', 'npm', ['run', 'build:apresentacao'])
await exigirPortaLivre()   // a porta pode ter sido ocupada durante o build

// Aviso curto no terminal (o site normal, npm start, não mostra isto).
console.log(`
┌──────────────────────────────────────────────────────────────────────
│ MODO DE TESTES (APRESENTAÇÃO) DO BAÚ DAS LENDAS
│ Sem conta, API ou banco; vários baús por dia.
│ Progresso TEMPORÁRIO: as cartas somem ao atualizar ou fechar a aba.
│ Endereço:  http://localhost:${PORTA}
│ QR para imprimir:  ${join(RAIZ, 'IMPRESSAO')}${sep}QR-APRESENTACAO-A4.pdf
│ Celular: a câmera exige HTTPS (docs/MODO-APRESENTACAO.md). Ctrl+C encerra.
└──────────────────────────────────────────────────────────────────────
`)

const vite = join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js')
const servidor = spawn(process.execPath, [vite, 'preview', '--mode', 'apresentacao', '--port', String(PORTA), '--strictPort'],
  { cwd: RAIZ, stdio: 'inherit' })
let saindo = false
const encerrar = sinal => {
  if (saindo) return
  saindo = true
  if (servidor.exitCode === null) servidor.kill(sinal)
}
process.on('SIGINT', () => encerrar('SIGINT'))
process.on('SIGTERM', () => encerrar('SIGTERM'))
servidor.on('exit', (codigo, sinal) => {
  if (!saindo && codigo) console.error(`\nO servidor da apresentação parou (código ${codigo}).`)
  process.exit(saindo || sinal ? 0 : (codigo ?? 0))
})

// Confirma o endereço que está de fato respondendo (o Vite usa exatamente esta porta: --strictPort).
for (let i = 0; i < 150 && servidor.exitCode === null; i++) {
  try {
    const resposta = await fetch(`http://localhost:${PORTA}/modo.js`)
    if (resposta.ok && /APRESENTACAO = true/.test(await resposta.text())) {
      console.log(`\n✓ Modo de testes servido em http://localhost:${PORTA} — abra no navegador.\n`)
      break
    }
  } catch { /* ainda subindo */ }
  await new Promise(r => setTimeout(r, 200))
}
