/* =========================================================
   DIAGNÓSTICO E INICIALIZAÇÃO CONFIÁVEL DA CASA
   - Captura erros de scripts, módulos, recursos e do primeiro ciclo.
   - Guarda métricas e fases apenas em memória (sem armazenamento local).
   - Só confirma "pronta" após inicialização essencial e primeiro ciclo válido.
   ========================================================= */
window.Bau = window.Bau || {};

Bau.diagnostico = (function () {
  const query = new URLSearchParams(location.search);
  const embutida = query.get('embutido') === '1' && window.parent !== window;
  const inicio = performance.now();
  const fases = {};
  const erros = [];
  const avisos = [];
  const tarefasLongas = [];

  let faseAtual = 'recursos';
  let ciclos = 0;
  let primeiroCicloOk = false;
  let prontaEnviada = false;
  let erroEnviado = false;
  let encerrado = false;
  let ultimoQuadroInfo = null;

  if (typeof PerformanceObserver === 'function') {
    try {
      const obs = new PerformanceObserver(function (lista) {
        lista.getEntries().forEach(function (entry) {
          if (tarefasLongas.length < 40) {
            tarefasLongas.push({
              inicio: Math.round(entry.startTime),
              duracaoMs: Math.round(entry.duration)
            });
          }
        });
      });
      obs.observe({ entryTypes: ['longtask'] });
    } catch { /* longtask não suportado neste navegador */ }
  }

  function enviar(payload) {
    if (!embutida || encerrado) return;
    try {
      window.parent.postMessage({ bau: true, ...payload }, location.origin);
    } catch { /* janela pai indisponível */ }
  }

  function iniciarFase(nome) {
    faseAtual = nome;
    if (!fases[nome]) fases[nome] = { inicio: Math.round(performance.now() - inicio), fim: null, duracaoMs: null };
    if (!prontaEnviada && !erroEnviado) enviar({ tipo: 'fase', fase: nome });
  }

  function fimFase(nome) {
    const agora = performance.now() - inicio;
    const f = fases[nome] || (fases[nome] = { inicio: Math.round(agora), fim: null, duracaoMs: null });
    f.fim = Math.round(agora);
    f.duracaoMs = Math.max(0, Math.round(agora - f.inicio));
  }

  function limparDetalhe(erro) {
    if (!erro) return 'Erro desconhecido';
    if (typeof erro === 'string') return erro.slice(0, 240);
    return String(erro.message || erro).slice(0, 240);
  }

  function snapshot() {
    const palco = document.getElementById('palco');
    const cena = document.getElementById('cena');
    const mundo = document.getElementById('mundo');
    return {
      fase: faseAtual,
      decorridoMs: Math.round(performance.now() - inicio),
      ciclos,
      primeiroCicloOk,
      prontaEnviada,
      erroEnviado,
      fases: { ...fases },
      tarefasLongas: tarefasLongas.slice(),
      erros: erros.slice(),
      avisos: avisos.slice(),
      dimensoes: {
        viewport: [window.innerWidth, window.innerHeight],
        dpr: Number(window.devicePixelRatio || 1),
        palco: palco ? [palco.clientWidth, palco.clientHeight] : null,
        cena: cena ? [cena.clientWidth, cena.clientHeight] : null,
        mundo: mundo ? [mundo.clientWidth, mundo.clientHeight] : null
      },
      ultimoQuadroInfo,
      nosDom: document.querySelectorAll('*').length,
      trechos: window.Bau?.trechos?.ativos ? window.Bau.trechos.ativos() : null,
      movimentoReduzido: window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
    };
  }

  function aviso(origem, detalhe) {
    if (avisos.length >= 40) avisos.shift();
    avisos.push({
      origem: String(origem || 'opcional'),
      detalhe: limparDetalhe(detalhe),
      emMs: Math.round(performance.now() - inicio)
    });
  }

  function falhar(origem, erro, codigo) {
    const detalhe = limparDetalhe(erro);
    if (erros.length < 30) {
      erros.push({
        fase: faseAtual,
        origem: String(origem || 'casa'),
        codigo: String(codigo || 'erro-casa'),
        detalhe,
        emMs: Math.round(performance.now() - inicio)
      });
    }
    if (erroEnviado || encerrado) return;
    erroEnviado = true;
    faseAtual = 'erro';
    enviar({
      tipo: 'erro',
      fase: erros[0]?.fase || faseAtual,
      codigo: String(codigo || 'erro-casa'),
      detalhe,
      diagnostico: snapshot()
    });
  }

  function confirmarPrimeiroCiclo(info) {
    ciclos++;
    ultimoQuadroInfo = info || null;
    if (primeiroCicloOk || erroEnviado || encerrado) return;

    const palco = document.getElementById('palco');
    const larguraPalco = palco ? palco.clientWidth : 0;
    const alturaPalco = palco ? palco.clientHeight : 0;
    const lendasOk = Array.isArray(window.Bau?.lendas) && window.Bau.lendas.length === 60;
    const kitOk = Boolean(window.Bau?.corredor?.kit && window.Bau.corredor.kit.mundo !== null);
    const transformOk = Boolean(info && info.transformAplicada);

    if (larguraPalco <= 0 || alturaPalco <= 0 || !lendasOk || !kitOk || !transformOk) {
      falhar(
        'primeiro-ciclo',
        `Estado inválido no primeiro ciclo (palco ${larguraPalco}x${alturaPalco}, lendas=${window.Bau?.lendas?.length || 0}, transform=${transformOk}).`,
        'primeiro-ciclo-invalido'
      );
      return;
    }

    fimFase('primeiro-ciclo');
    primeiroCicloOk = true;
    faseAtual = 'pronta';
    prontaEnviada = true;
    enviar({ tipo: 'pronta', diagnostico: snapshot() });
  }

  function registrarCiclo(info) {
    if (!primeiroCicloOk) {
      confirmarPrimeiroCiclo(info);
    } else {
      ciclos++;
      ultimoQuadroInfo = info || ultimoQuadroInfo;
    }
  }

  function encerrar() {
    encerrado = true;
  }

  // Captura erros de carregamento de recursos (<script>, <link>, imagens essenciais) e erros de script.
  window.addEventListener('error', function (ev) {
    if (encerrado) return;
    const alvo = ev.target;
    if (alvo && alvo !== window) {
      const tag = alvo.tagName || '';
      const src = alvo.src || alvo.href || '';
      if (alvo.matches?.('.carta-arte-ilustrada') || alvo.dataset?.opcional === '1') {
        aviso('recurso-opcional', `${tag}: ${src}`);
        return;
      }
      if (tag === 'SCRIPT' || tag === 'LINK' || alvo.dataset?.essencial === '1') {
        falhar('recurso', `Falha ao carregar ${tag.toLowerCase()}: ${src || 'desconhecido'}`, 'recurso-ausente');
      } else {
        aviso('recurso', `${tag}: ${src}`);
      }
      return;
    }
    const msg = ev.message || (ev.error && ev.error.message) || 'Erro de execução na casa';
    if (!prontaEnviada) {
      falhar(faseAtual, msg, 'erro-script');
    } else if (erros.length < 30) {
      erros.push({ fase: faseAtual, origem: 'runtime', codigo: 'erro-runtime', detalhe: limparDetalhe(msg), emMs: Math.round(performance.now() - inicio) });
    }
  }, true);

  window.addEventListener('unhandledrejection', function (ev) {
    if (encerrado) return;
    const msg = limparDetalhe(ev.reason);
    if (!prontaEnviada) {
      falhar(faseAtual, msg, 'promessa-rejeitada');
    } else {
      aviso('promessa-rejeitada', msg);
    }
  });

  window.addEventListener('pagehide', encerrar);

  iniciarFase('recursos');

  return {
    iniciarFase,
    fimFase,
    aviso,
    falhar,
    registrarCiclo,
    confirmarPrimeiroCiclo,
    encerrar,
    relatorio: snapshot,
    get fase() { return faseAtual; },
    get encerrado() { return encerrado; },
    get pronta() { return prontaEnviada; }
  };
})();
