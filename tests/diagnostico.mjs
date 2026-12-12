// Diagnóstico das suítes de navegador (Playwright como biblioteca). Para cada execução:
//  - pasta própria: tests/artifacts/diagnostico/<suite>/<data-hora>-r<rodada>-p<pid>/ (nunca sobrescrita);
//  - relatorio.json + execucao.log: etapas (início, fim, duração), build, origem, porta, navegador,
//    carga do sistema, última ação e última verificação, erros de console, pageerror, requisições que
//    falharam e respostas HTTP ≥ 400;
//  - trace do Playwright de cada contexto, iniciado ANTES das ações e gravado antes de fechar, inclusive
//    numa exceção; na falha, também captura de tela e estado de cada página (URL, data-*, iframes).
//    Sucesso: traces descartados (BAU_TEST_TRACE=sempre para guardar sempre). BAU_TEST_TRACE=nao (uso
//    explícito) não inicia o trace (nem screenshots/snapshots contínuos); captura e estado na falha continuam;
//  - fila: suítes que usam GPU esperam a outra terminar (tests/artifacts/.fila-navegador.lock), para não
//    disputar a GPU; BAU_TEST_SEM_FILA=1 desliga a espera (fica registrado);
//  - BAU_TEST_FALHA_CONTROLADA=<etapa>: falha proposital depois dessa etapa, para conferir esta coleta.
// Só dados fictícios: nada de .env, senhas reais, tokens ou cookies (cabeçalhos não são registrados).
// Abrir um trace: npx playwright show-trace <pasta>/trace-<contexto>.zip
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs'
import { loadavg, cpus } from 'node:os'
import { join } from 'node:path'

const RAIZ = 'tests/artifacts/diagnostico'
const FILA = 'tests/artifacts/.fila-navegador.lock'
const SEM_TRACE = process.env.BAU_TEST_TRACE === 'nao'   // opção explícita; padrão: trace ligado
const vivo = pid => { try { process.kill(pid, 0); return true } catch { return false } }
const agora = () => new Date().toISOString()
const processosDeNavegador = () => {
  try { return execFileSync('pgrep', ['-c', '-f', 'chrom(e|ium)'], { encoding: 'utf8' }).trim() } catch { return '0' }
}
const carga = () => ({ loadavg: loadavg().map(n => +n.toFixed(2)), cpus: cpus().length, processosChromium: Number(processosDeNavegador()) })

// Espera a vez na fila das suítes de navegador (mesmo computador). Devolve a função que libera.
async function entrarNaFila(suite, log) {
  mkdirSync('tests/artifacts', { recursive: true })
  if (process.env.BAU_TEST_SEM_FILA === '1') { log('fila desligada (BAU_TEST_SEM_FILA=1)'); return () => {} }
  const inicio = Date.now()
  for (;;) {
    try { writeFileSync(FILA, JSON.stringify({ pid: process.pid, suite, desde: agora() }), { flag: 'wx' }); break }
    catch {
      let dono = null
      try { dono = JSON.parse(readFileSync(FILA, 'utf8')) } catch { /* escrevendo */ }
      if (dono && !vivo(dono.pid)) { rmSync(FILA, { force: true }); continue }   // trava abandonada
      if (Date.now() - inicio > 30 * 60 * 1000) throw Error(`fila ocupada há 30 min por ${JSON.stringify(dono)}`)
      if (Date.now() - inicio < 1000) log(`aguardando a suíte ${dono?.suite} (pid ${dono?.pid}) terminar: suítes de navegador rodam em sequência`)
      await new Promise(r => setTimeout(r, 1000))
    }
  }
  if (Date.now() - inicio > 1000) log(`fila liberada após ${Math.round((Date.now() - inicio) / 1000)} s`)
  let solta = false
  const liberar = () => {
    if (solta) return; solta = true
    try { if (JSON.parse(readFileSync(FILA, 'utf8')).pid === process.pid) rmSync(FILA, { force: true }) } catch { /* já saiu */ }
  }
  process.on('exit', liberar)
  return liberar
}

export async function criarDiagnostico({ suite, origem, build = null, navegador = {} }) {
  const rodada = process.env.BAU_TEST_RODADA || '1'
  const pasta = join(RAIZ, suite, `${agora().replace(/[:.]/g, '-')}-r${rodada}-p${process.pid}`)
  mkdirSync(pasta, { recursive: true })
  const arquivoLog = join(pasta, 'execucao.log')
  const log = texto => { const linha = `[${agora()}] ${texto}`; appendFileSync(arquivoLog, linha + '\n') }
  const liberarFila = await entrarNaFila(suite, texto => { log(texto); console.log(`(diagnóstico) ${texto}`) })
  const falhaControlada = process.env.BAU_TEST_FALHA_CONTROLADA || null
  const relatorio = {
    suite, rodada, pid: process.pid, inicio: agora(), fim: null, resultado: 'em andamento',
    origem, porta: origem ? new URL(origem).port : null, build, navegador, node: process.version,
    cargaInicial: carga(), cargaNaFalha: null, fila: process.env.BAU_TEST_SEM_FILA === '1' ? 'desligada' : 'sequencial',
    falhaControlada, trace: SEM_TRACE ? 'desligado (BAU_TEST_TRACE=nao)' : 'ligado', etapas: [], ultimaAcao: null, ultimaVerificacao: null,
    console: [], pageerrors: [], requisicoesFalhas: [], respostasHttp: [], erro: null, artefatos: [],
  }
  const contextos = new Map()                    // contexto → nome
  let etapaAtual = null
  const salvar = () => writeFileSync(join(pasta, 'relatorio.json'), JSON.stringify(relatorio, null, 2))
  log(`suíte ${suite}, rodada ${rodada}, origem ${origem}, build ${build}`)
  salvar()

  function observarPagina(nome, page) {
    page.on('console', msg => {
      if (msg.type() !== 'error' && msg.type() !== 'warning') return
      relatorio.console.push({ quando: agora(), contexto: nome, etapa: etapaAtual, tipo: msg.type(), texto: msg.text().slice(0, 500), url: msg.location()?.url })
    })
    page.on('pageerror', erro => relatorio.pageerrors.push({ quando: agora(), contexto: nome, etapa: etapaAtual, texto: String(erro?.stack || erro).slice(0, 1500) }))
  }
  const api = {
    pasta, log,
    // Contexto com trace já gravando e ouvintes de console, erros e rede.
    async contexto(browser, nome, opcoes = {}) {
      const contexto = await browser.newContext(opcoes)
      contextos.set(contexto, nome)
      if (!SEM_TRACE) await contexto.tracing.start({ name: `${suite}-${nome}`, title: `${suite} · ${nome}`, screenshots: true, snapshots: true, sources: true })
      contexto.on('page', page => observarPagina(nome, page))
      contexto.on('requestfailed', r => relatorio.requisicoesFalhas.push({ quando: agora(), contexto: nome, etapa: etapaAtual, url: r.url(), motivo: r.failure()?.errorText }))
      contexto.on('response', r => {
        if (r.status() >= 400) relatorio.respostasHttp.push({ quando: agora(), contexto: nome, etapa: etapaAtual, status: r.status(), metodo: r.request().method(), url: r.url() })
      })
      return contexto
    },
    // Fecha um contexto que terminou bem: grava o trace só com BAU_TEST_TRACE=sempre.
    async fechar(contexto) {
      const nome = contextos.get(contexto)
      contextos.delete(contexto)
      try {
        if (SEM_TRACE) { /* trace não iniciado */ }
        else if (process.env.BAU_TEST_TRACE === 'sempre') { const arq = join(pasta, `trace-${nome}.zip`); await contexto.tracing.stop({ path: arq }); relatorio.artefatos.push(arq) }
        else await contexto.tracing.stop()
      } catch (e) { log(`aviso: trace de ${nome} não encerrado: ${e.message}`) }
      await contexto.close().catch(e => log(`aviso: fechar ${nome}: ${e.message}`))
    },
    acao(descricao) { relatorio.ultimaAcao = { quando: agora(), etapa: etapaAtual, descricao } },
    verificacao(descricao) { relatorio.ultimaVerificacao = { quando: agora(), etapa: etapaAtual, descricao } },
    // Etapa nomeada: início, fim e duração; o erro sobe intacto.
    async etapa(nome, fn) {
      const registro = { nome, inicio: agora(), fim: null, ms: null, resultado: 'em andamento' }
      relatorio.etapas.push(registro); etapaAtual = nome; log(`▸ ${nome}`); salvar()
      const t0 = performance.now()
      try {
        const valor = await fn()
        registro.resultado = 'ok'
        if (falhaControlada === nome) throw Object.assign(Error(`Falha controlada (BAU_TEST_FALHA_CONTROLADA=${nome}): conferência do diagnóstico, não é falha do site.`), { controlada: true })
        return valor
      } catch (erro) { registro.resultado = erro?.controlada ? 'falha controlada' : 'falhou'; throw erro }
      finally { registro.fim = agora(); registro.ms = Math.round(performance.now() - t0); log(`  ${registro.resultado} em ${registro.ms} ms`); salvar() }
    },
    // Fim da execução: nunca lança; a falha original é preservada pelo chamador.
    async finalizar(erro) {
      relatorio.fim = agora()
      relatorio.resultado = erro ? (erro.controlada ? 'falha controlada' : 'falhou') : 'passou'
      if (erro) {
        relatorio.erro = { mensagem: String(erro?.message || erro), pilha: String(erro?.stack || '').slice(0, 4000), etapa: etapaAtual }
        relatorio.cargaNaFalha = carga()
        for (const [contexto, nome] of contextos) {
          for (const [i, page] of contexto.pages().entries()) {
            const base = join(pasta, `${nome}-pagina${i + 1}`)
            try { await page.screenshot({ path: `${base}.png`, timeout: 5000 }); relatorio.artefatos.push(`${base}.png`) }
            catch (e) { log(`aviso: captura de ${base} falhou: ${e.message}`) }
            try {
              const estado = { url: page.url(), quadros: [] }
              for (const quadro of page.frames()) {
                estado.quadros.push(await quadro.evaluate(() => ({
                  url: location.href, dataset: { ...document.documentElement.dataset },
                  titulo: document.title, status: document.querySelector('#status')?.textContent ?? null,
                  selo: document.querySelector('.selo-apresentacao')?.textContent ?? null,
                  dialogos: [...document.querySelectorAll('dialog[open], [role=dialog]')].map(d => d.className || d.id),
                })).catch(e => ({ url: quadro.url(), erro: e.message })))
              }
              writeFileSync(`${base}-estado.json`, JSON.stringify(estado, null, 2)); relatorio.artefatos.push(`${base}-estado.json`)
            } catch (e) { log(`aviso: estado de ${base} falhou: ${e.message}`) }
          }
        }
      }
      for (const [contexto, nome] of contextos) {
        const guardar = erro || process.env.BAU_TEST_TRACE === 'sempre'
        const arq = join(pasta, `trace-${nome}.zip`)
        if (SEM_TRACE) continue
        try { if (guardar) { await contexto.tracing.stop({ path: arq }); relatorio.artefatos.push(arq) } else await contexto.tracing.stop() }
        catch (e) { log(`aviso: trace de ${nome} não gravado: ${e.message}`) }
      }
      contextos.clear()
      log(`resultado: ${relatorio.resultado}${erro ? ` — ${relatorio.erro.mensagem}` : ''}`)
      try { salvar() } catch (e) { console.error('relatório não gravado:', e.message) }
      liberarFila()
      if (erro) console.error(`\n(diagnóstico) evidências em ${pasta}\n  relatorio.json · execucao.log · capturas · trace-*.zip (npx playwright show-trace <arquivo>)`)
      return pasta
    },
  }
  return api
}

