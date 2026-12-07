/* =========================================================
   MAIN — liga tudo: limiar, mouse, scroll, ficha, planta,
   dossiê, relógio e som.
   ========================================================= */
import { api } from '../../api.js';
import { collection } from './colecao.js';
import { houseCatalog } from './house-catalog.js';
import { exhibitCards } from '../../card-art.js';
import { APRESENTACAO } from '../../modo.js';
import { recurso } from '../../caminhos.js';

// Aberta fora do site, config.js já redirecionou para "/": não monta a casa à toa.
if (!Bau.embutida) await new Promise(() => {});

const acPrincipal = new AbortController();
const encerrarCasa = () => {
  if (!acPrincipal.signal.aborted) acPrincipal.abort();
  Bau.diagnostico?.encerrar();
  Bau.corredor?.destruir?.();
  Bau.planta?.encerrar?.();
  Bau.eggs?.encerrar?.();
  Bau.aparicoes?.encerrar?.();
  Bau.jardim?.encerrar?.();
};
window.addEventListener('pagehide', encerrarCasa, { once: true });

Bau.diagnostico?.fimFase('recursos');
Bau.diagnostico?.iniciarFase('catalogo');
const decorations = Bau.lendas;
try {
  let catalog;
  // Apresentação: nada de API; o catálogo vem do arquivo oficial publicado com o site.
  try { if (APRESENTACAO) throw Error('apresentação'); catalog = await api('/legends'); }
  catch {
    // O catálogo público é curatorial. Não substitui a coleção autenticada.
    const response = await fetch(recurso('/lendas-ra.json'), { signal: acPrincipal.signal });
    if (!response.ok) throw Error('Catálogo indisponível.');
    catalog = await response.json();
  }
  Bau.lendas = houseCatalog(catalog, decorations);
  Bau.exposicao = exhibitCards.map(extra => ({ ...decorations.find(l => l.id === extra.id), ...extra }));
  Bau.diagnostico?.fimFase('catalogo');
} catch (err) {
  if (acPrincipal.signal.aborted || err?.name === 'AbortError') await new Promise(() => {});
  document.getElementById('dica').textContent = 'Não foi possível carregar as lendas oficiais. Atualize a página.';
  Bau.diagnostico?.falhar('catalogo', err, 'catalogo-indisponivel');
  throw Error('Catálogo oficial indisponível.');
}

(async function () {
  const signal = acPrincipal.signal;
  if (signal.aborted) return;
  const $ = (id) => document.getElementById(id);
  const L = Bau.lendas;
  const C = Bau.corredor;
  const body = document.body;
  const vistos = new Set();
  // Modo toque (config.js, etapa 14): câmera fixa por parada, setas como controle principal.
  const TOQUE = Bau.modoToque === true;
  document.addEventListener('error', function (event) {
    if (!event.target.matches?.('.carta-arte-ilustrada')) return;
    const text = document.createElement('span'); text.className = 'abs carta-lacrada';
    text.textContent = 'IMAGEM INDISPONÍVEL'; event.target.replaceWith(text);
  }, { capture: true, signal });

  /* ---------- ficha ---------- */
  function atualizarFicha(i) {
    const l = L[i];
    vistos.add(i);
    const ficha = $('ficha');
    ficha.classList.add('trocando');
    setTimeout(function () {
      $('ficha-num').textContent = `REGISTRO ${l.num} / ${Bau.TOTAL_REGISTROS}`;
      $('ficha-local').textContent = l.local;
      $('ficha-nome').textContent = l.nome;
      $('ficha-frase').textContent = l.frase;
      ficha.classList.remove('trocando');
    }, 350);
    $('rodape-cam').textContent = 'CAM 02 — ' + l.ala;
    Bau.planta.marcarVisto(i);
    $('btn-ant').disabled = i === 0;
    // Toque: sem passar do último registro (no computador, "próxima" no fim segue até o fundo do corredor).
    if (TOQUE) $('btn-prox').disabled = i >= L.length - 1;
  }

  /* ---------- jardim → porta → corredor ---------- */
  // O scroll anda direto: atravessa o jardim, a porta abre sozinha
  // quando você chega perto e você entra no corredor sem parar.
  function saiuDoPortao(longe) {
    body.classList.toggle('abrindo', longe);           // o texto da entrada some
    if (longe && !Bau.som.ligado) alternarSom(true);
  }
  function entrouNaCasa(dentro) {
    body.classList.toggle('dentro', dentro);           // painel da lenda, planta etc.
    $('nav-corredor')?.classList.toggle('ativo', dentro);
    $('dica').textContent = TOQUE
      ? (dentro ? 'USE AS SETAS PARA EXPLORAR AS CARTAS' : 'TOQUE EM SEGUIR AS PEGADAS PARA ENTRAR')
      : (dentro ? 'MOVA O MOUSE PARA OLHAR · ROLE PARA CAMINHAR' : 'MOVA O MOUSE PARA OLHAR · ROLE PARA ATRAVESSAR O JARDIM');
    if (!dentro) $('rodape-cam').textContent = 'CAM 01 — JARDIM';
  }

  function seguirPegadas() {                           // anda sozinho até a 1ª lenda
    if (!Bau.som.ligado) alternarSom(true);
    C.seguir(C.alvoDe(0), 950);
  }
  function entrarDireto() {
    if (!Bau.som.ligado) alternarSom(true);
    C.entrar();
  }
  function voltarAoPortao() { C.sair(); }

  $('btn-entrar').addEventListener('click', seguirPegadas);
  $('nav-corredor')?.addEventListener('click', function (ev) { ev.preventDefault(); entrarDireto(); });
  $('marca')?.addEventListener('click', function (ev) { ev.preventDefault(); voltarAoPortao(); });

  /* ---------- conversa com o site (cabeçalho Início · Álbum · Câmera) ---------- */
  let somAntesDaPausa = false;
  window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin || ev.source !== window.parent || !ev.data?.bau) return;
    if (ev.data.tipo === 'pausar') {
      const pausar = Boolean(ev.data.valor);
      if (pausar === Bau.pausado) return;
      Bau.pausado = pausar;
      if (pausar) { somAntesDaPausa = Bau.som.ligado; if (somAntesDaPausa) alternarSom(false); }
      else { if (somAntesDaPausa) alternarSom(true); Bau.retomar(); }
    }
    if (ev.data.tipo === 'portao') voltarAoPortao();
  }, { signal });
  // Pede ao site para abrir o livro (Álbum) nesta carta. Não concede nada: o livro só
  // mostra a leitura se a carta já estiver na coleção da conta.
  function abrirNoAlbum(id) {
    window.parent.postMessage({ bau: true, tipo: 'abrir-album', carta: id }, location.origin);
  }

  /* ---------- mouse: olhar + lanterna ----------
     Toque (etapa 14): nenhum destes ouvintes é registrado. Arrastar o dedo, tocar fora dos controles,
     inclinar ou girar o aparelho não mexe na câmera virtual, e o sensor de orientação nem é pedido. */
  if (!TOQUE) window.addEventListener('pointermove', function (ev) {
    const nx = (ev.clientX / window.innerWidth) * 2 - 1;
    const ny = (ev.clientY / window.innerHeight) * 2 - 1;
    C.olhar(nx, ny);
    document.documentElement.style.setProperty('--px', nx.toFixed(3));
    document.documentElement.style.setProperty('--py', ny.toFixed(3));
    body.style.setProperty('--mx', ev.clientX + 'px');
    body.style.setProperty('--my', ev.clientY + 'px');
  }, { signal });
  // computador com sensor (raro): girar o aparelho também olha em volta (exceto com movimento reduzido)
  if (!TOQUE) window.addEventListener('deviceorientation', function (ev) {
    if (ev.gamma == null || Bau.movimentoReduzido || Bau.pausado) return;
    C.olhar(Math.max(-1, Math.min(1, ev.gamma / 30)), Math.max(-1, Math.min(1, (ev.beta - 60) / 30)));
  }, { signal });

  /* ---------- caminhar: roda do mouse, teclado, toque ---------- */
  // roda do mouse: anda direto (sem travar), mais rápido no jardim
  const RODA_FORA = 3.2, RODA_DENTRO = 2.2;
  if (!TOQUE) window.addEventListener('wheel', function (ev) {
    let d = ev.deltaY * (ev.deltaMode === 1 ? 40 : 1);  // alguns mouses mandam "linhas"
    d = Math.max(-160, Math.min(160, d));
    C.andar(d * (C.estado.dentro ? RODA_DENTRO : RODA_FORA));
  }, { passive: true, signal });

  // setas e botões: uma lenda por vez
  function passo(dir) {
    const e = C.estado;
    if (TOQUE) {
      // Uma carta por acionamento, sem contornar a lista; do jardim, "próxima" entra na 1ª parada.
      if (!e.dentro) { if (dir > 0) seguirPegadas(); return; }
      if (C.irPara(e.i + dir)) Bau.eggs.garra();
      return;
    }
    if (!e.dentro) { C.andar(dir * 700); return; }
    if (dir < 0 && e.kisaragi) { C.irPara(L.length - 1); return; }
    C.irPara(e.i + dir);
    Bau.eggs.garra();
  }

  window.addEventListener('keydown', function (ev) {
    if (!$('ajuda').hidden) return;                     // a Ajuda aberta recebe o teclado
    if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(ev.key)) { ev.preventDefault(); passo(1); }
    if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(ev.key)) { ev.preventDefault(); passo(-1); }
    // atalhos de apresentação: a s d f g h j k l ç
    if (!ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      const TECLAS = { a: 1, s: 2, d: 3, f: 4, g: 5, j: 6, k: 7, l: 8, 'ç': 9 };
      const tecla = ev.key.toLowerCase();
      if (tecla === 'h') Bau.som.risada();
      else if (TECLAS[tecla]) Bau.aparicoes.forcar(TECLAS[tecla]);
      else if (/^[0-9]$/.test(ev.key)) Bau.aparicoes.forcar(Number(ev.key));
    }
    if (ev.key === 'Enter' && body.classList.contains('dentro') && document.activeElement === document.body) abrirDossie(C.estado.i);
  }, { signal });

  // Arrastar para caminhar: só fora do modo toque (no toque, as setas fazem a navegação).
  let toqueY = null;
  if (!TOQUE) {
    window.addEventListener('touchstart', (ev) => { toqueY = ev.touches[0].clientY; }, { passive: true, signal });
    window.addEventListener('touchend', function (ev) {
      if (toqueY === null) return;
      const dy = toqueY - ev.changedTouches[0].clientY;
      if (Math.abs(dy) > 30) C.andar(dy * (C.estado.dentro ? 3 : 5));
      toqueY = null;
    }, { passive: true, signal });
  }

  if (TOQUE) {
    $('btn-prox').addEventListener('click', () => passo(1));
    $('btn-ant').addEventListener('click', () => passo(-1));
  } else {
    $('btn-prox').addEventListener('click', () => C.irPara(C.estado.i + 1));
    $('btn-ant').addEventListener('click', () => C.irPara(C.estado.i - 1));
  }
  $('btn-dossie').addEventListener('click', () => abrirDossie(C.estado.i));

  /* ---------- leitura no livro ---------- */
  // O dossiê próprio da casa foi substituído pelo livro do site (Álbum): quadros, Enter e
  // "VER NO ÁLBUM" abrem a carta lá. A exposição do Saci continua na mesa de cartas.
  function abrirDossie(i) { abrirNoAlbum(L[i].id); }
  Bau.abrirDossie = abrirDossie;
  Bau.abrirExposicao = function (id) {
    const destino = recurso('/casa/cartas.html') + '?carta=' + encodeURIComponent(id);
    // Apresentação: em outra aba, para não trocar a página que guarda a coleção desta aba.
    if (APRESENTACAO) window.open(destino, '_blank', 'noopener');
    else window.top.location.assign(destino);
  };
  collection.addEventListener('change', function () { C.atualizarColecao(); }, { signal });

  /* ---------- ajuda: uso, modo da câmera e diagnóstico (etapa 15) ----------
     Nada é gravado no navegador nem enviado para fora. A versão do build (versao.json) só é pedida
     quando a Ajuda abre. Trocar o modo pede ao site para recriar a casa nesta mesma posição. */
  const ajuda = $('ajuda'), btnAjuda = $('btn-ajuda');
  let versaoTexto = null;
  function linhaDado(dl, rotulo, valor) {
    const dt = document.createElement('dt'); dt.textContent = rotulo;
    const dd = document.createElement('dd'); dd.textContent = valor;
    dl.append(dt, dd);
  }
  function preencherAjuda() {
    $('ajuda-uso').textContent = TOQUE
      ? 'Use as setas: Carta anterior (esquerda) e Próxima carta (direita). A câmera fica parada em cada carta; mover o aparelho ou arrastar o dedo não muda a visão. Toque na carta em foco para vê-la no Álbum.'
      : 'Mova o mouse para olhar e role para caminhar; as setas do teclado e os botões trocam de carta. Clique na carta em foco para vê-la no Álbum.';
    ajuda.querySelectorAll('[data-modo]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.modo === 'toque') === TOQUE)); });
    const dl = $('ajuda-dados'); dl.replaceChildren();
    linhaDado(dl, 'Versão', versaoTexto || 'consultando…');
    linhaDado(dl, 'Modo', (TOQUE ? 'câmera fixa · perfil leve' : 'câmera livre · computador') + ' (' + Bau.modoOrigem + ')');
    Object.entries(Bau.consultas).forEach(function ([k, v]) { linhaDado(dl, k, String(v)); });
    linhaDado(dl, 'Tela', `${innerWidth}×${innerHeight} · DPR ${devicePixelRatio}`);
    linhaDado(dl, 'Sensor de orientação', TOQUE ? 'não ouvido' : 'ouvido (olhar)');
    const t = Bau.trechos?.ativos?.();
    if (t) linhaDado(dl, 'Trechos montados / em cache', `${t.montados} / ${t.emCache}`);
  }
  function abrirAjuda() {
    preencherAjuda();
    ajuda.hidden = false; btnAjuda.setAttribute('aria-expanded', 'true');
    $('ajuda-fechar').focus();
    if (versaoTexto === null) {
      fetch(recurso('/versao.json'), { cache: 'no-store', signal }).then(r => r.ok ? r.json() : null).then(function (v) {
        versaoTexto = v ? `${v.commit}${v.alteracoesLocais ? ' + alterações locais' : ''} · ${String(v.gerado).replace('T', ' ').slice(0, 16)} UTC · ${v.modo}` : 'sem versao.json (servidor de desenvolvimento?)';
        if (!ajuda.hidden) preencherAjuda();
      }).catch(function () { versaoTexto = 'indisponível'; if (!ajuda.hidden) preencherAjuda(); });
    }
  }
  function fecharAjuda() { if (ajuda.hidden) return; ajuda.hidden = true; btnAjuda.setAttribute('aria-expanded', 'false'); btnAjuda.focus(); }
  btnAjuda.addEventListener('click', function () { if (ajuda.hidden) abrirAjuda(); else fecharAjuda(); }, { signal });
  $('ajuda-fechar').addEventListener('click', fecharAjuda, { signal });
  ajuda.addEventListener('click', function (ev) { if (ev.target === ajuda) fecharAjuda(); }, { signal });
  ajuda.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); fecharAjuda(); return; }
    if (ev.key !== 'Tab') return;                       // foco preso no diálogo
    const focaveis = [...ajuda.querySelectorAll('button, summary')].filter(el => el.offsetParent !== null);
    const i = focaveis.indexOf(document.activeElement);
    if (ev.shiftKey && i <= 0) { ev.preventDefault(); focaveis.at(-1).focus(); }
    else if (!ev.shiftKey && i === focaveis.length - 1) { ev.preventDefault(); focaveis[0].focus(); }
  }, { signal });
  ajuda.querySelectorAll('[data-modo]').forEach(function (b) {
    b.addEventListener('click', function () {
      const querToque = b.dataset.modo === 'toque';
      if (querToque === TOQUE) { fecharAjuda(); return; }     // já está neste modo: nada a recriar
      const e = C.estado;
      const camZ = e.dentro ? C.zDaCartaNoModo(e.i, querToque) : Math.round(e.camZ);
      window.parent.postMessage({ bau: true, tipo: 'modo-casa', modo: b.dataset.modo, camZ }, location.origin);
    }, { signal });
  });

  /* ---------- som ---------- */
  function alternarSom(forcar) {
    const ligar = typeof forcar === 'boolean' ? forcar : !Bau.som.ligado;
    if (ligar) Bau.som.ligar(); else Bau.som.desligar();
    $('btn-som').setAttribute('aria-pressed', String(ligar));
    $('btn-som').textContent = 'SOM: ' + (ligar ? 'LIGADO' : 'DESLIGADO');
  }
  $('btn-som').addEventListener('click', () => alternarSom());

  /* ---------- relógios ---------- */
  function relogios() {
    const agora = new Date();
    const h = agora.getHours(), m = agora.getMinutes();
    $('rodape-hora').textContent = agora.toTimeString().slice(0, 8);
    const rel = $('relogio-meianoite');
    if (h < 5) {
      rel.innerHTML = `Agora são <b>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}</b>. Já passou da meia-noite. Elas estão acordadas.`;
    } else {
      const faltam = (24 * 60) - (h * 60 + m);
      const fh = Math.floor(faltam / 60), fm = faltam % 60;
      rel.innerHTML = `Esta casa guardou sessenta. Agora são <b>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}</b>, e você ainda tem <b>${fh}h${String(fm).padStart(2, '0')}</b>.`;
    }
  }
  relogios();
  const timerRelogio = setInterval(relogios, 1000);
  signal.addEventListener('abort', () => clearInterval(timerRelogio), { once: true });

  /* ---------- modo projetor: ?brilho=1.5 na URL ajusta a claridade ---------- */
  const brilho = new URLSearchParams(location.search).get('brilho');
  if (brilho) document.documentElement.style.setProperty('--brilho', brilho);

  /* ---------- links do seu site (js/config.js) ---------- */
  document.querySelectorAll('[data-rota]').forEach(function (a) {
    const r = Bau.ROTAS && Bau.ROTAS[a.dataset.rota];
    if (r) a.setAttribute('href', r);
  });
  // Apresentação: Câmera e Álbum abrem dentro da página principal (uma navegação completa
  // descartaria a coleção da aba). Os demais links de rota (Início, conta) não navegam: o
  // cabeçalho do site já oferece Início, e a apresentação não tem conta.
  if (APRESENTACAO) {
    const pedir = { ra: 'abrir-camera', grimorio: 'abrir-album', lendas: 'abrir-album' };
    Bau.abrirCamera = function () { window.parent.postMessage({ bau: true, tipo: 'abrir-camera' }, location.origin); };
    document.addEventListener('click', function (ev) {
      const a = ev.target.closest?.('a[data-rota]');
      if (!a) return;
      ev.preventDefault();
      const tipo = pedir[a.dataset.rota];
      if (tipo) window.parent.postMessage({ bau: true, tipo }, location.origin);
    }, { capture: true, signal });
  }

  /* ---------- começar (montagem progressiva + sinal de "pronta" só após 1º ciclo válido) ---------- */
  const retomar = new URLSearchParams(location.search).get('z');
  try {
    await C.iniciar(L, atualizarFicha, { dentro: entrouNaCasa, saiu: saiuDoPortao }, { zInicial: retomar, signal });
    if (signal.aborted) return;

    /* ---------- estado leve para o site ----------
       Ao abrir o Álbum/conta, o site descarrega esta casa e guarda só a posição da câmera;
       ao voltar, a casa é recriada nesse ponto (?z=). Nada da coleção fica aqui. */
    let zEnviado = NaN;
    const timerEstado = setInterval(function () {
      if (signal.aborted) return;
      const z = Math.round(C.estado.camZ);
      if (Math.abs(z - zEnviado) < 20) return;
      zEnviado = z;
      window.parent.postMessage({ bau: true, tipo: 'estado', camZ: z }, location.origin);
    }, 700);
    signal.addEventListener('abort', () => clearInterval(timerEstado), { once: true });

    entrouNaCasa(C.estado.camZ > -1000);
    Bau.planta.montar();
    Bau.eggs.iniciar(signal);
    Bau.aparicoes.iniciar();
  } catch (err) {
    if (!signal.aborted && err?.name !== 'AbortError') {
      Bau.diagnostico?.falhar('montagem-inicial', err, 'erro-montagem');
    }
  }
})();
