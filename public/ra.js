// Página da câmera (/ra.html). Separa três coisas:
//  1. Prévia de vídeo (ra-camera.js): qualquer pessoa, após tocar em INICIAR CÂMERA e permitir.
//  2. Sessão (/auth/me): verificada em paralelo; 401 é o estado normal de visitante, não erro.
//  3. Leitura do QR + baú + sorteio (ra-leitor.js): só com sessão válida e câmera ativa.
// O servidor continua exigindo sessão em POST /api/draws; nada aqui autoriza um sorteio.
import { api } from './api.js';
import { PreviaCamera, erroDeCamera, permissaoDaCamera } from './ra-camera.js';
import { APRESENTACAO } from './modo.js';
import { BASE } from './caminhos.js';

// Build da apresentação: esta é a câmera do site normal (com conta e API). Lá a câmera abre dentro
// da página principal (/ra-apresentacao.html); um link antigo para /ra.html só volta ao início.
if (APRESENTACAO) { window.location.replace(BASE); await new Promise(() => {}); }   // início, dentro da base (etapa 11)

const $ = (selector) => document.querySelector(selector);
const STATUS = $('#status'), PROGRESSO = $('#progress'), CONVITE = $('#convite');
const startButton = $('#start'), openButton = $('#openChest');
const html = document.documentElement;

// Estado leve, também exposto em data-* para testes e suporte.
const estado = { sessao: 'verificando', camera: 'parada', leitura: 'desligada' };
function marcar() {
  html.dataset.sessao = estado.sessao; html.dataset.camera = estado.camera; html.dataset.leitura = estado.leitura;
}

const previa = new PreviaCamera($('#ar'));
let usuario = null, leitor = null, preparando = null, geracao = 0, ultimaVerificacao = 0;
let avisoCamera = '';

function status(texto) { STATUS.textContent = texto; }

// Mensagens conforme sessão × câmera (o leitor escreve as suas quando está ativo).
function atualizar() {
  marcar();
  const leitorAtivo = estado.leitura === 'ativa';
  CONVITE.hidden = estado.sessao !== 'visitante';
  $('#verificarConta').hidden = estado.sessao !== 'indisponivel';
  if (estado.sessao === 'visitante') PROGRESSO.textContent = 'PRÉVIA DA CÂMERA · VISITANTE';
  else if (estado.sessao === 'indisponivel') PROGRESSO.textContent = 'CONTA NÃO VERIFICADA';
  else if (estado.sessao === 'verificando' && !usuario) PROGRESSO.textContent = 'VERIFICANDO SUA CONTA…';
  if (estado.sessao !== 'conta') openButton.hidden = true;

  startButton.hidden = estado.camera === 'ativa';
  startButton.disabled = estado.camera === 'pedindo';
  startButton.textContent = estado.camera === 'falha' ? 'TENTAR NOVAMENTE' : 'INICIAR CÂMERA';

  if (estado.camera === 'pedindo') return status('Aguardando você permitir o uso da câmera no navegador…');
  if (estado.camera === 'falha') return status(avisoCamera);
  if (leitorAtivo) return;                       // o leitor informa QR reconhecido, baú etc.
  const camera = estado.camera === 'ativa';
  if (estado.sessao === 'visitante') return status(camera
    ? 'Prévia da câmera ativa. Sem conta, a leitura do QR e o baú ficam desligados.'
    : 'Toque em INICIAR CÂMERA para ver a imagem da câmera. Para ler o QR e abrir o baú, entre na sua conta.');
  if (estado.sessao === 'indisponivel') return status(camera
    ? 'Prévia da câmera ativa. Não foi possível verificar sua conta (servidor indisponível): a leitura do QR e o baú ficam desligados até a verificação funcionar.'
    : 'Não foi possível verificar sua conta agora (servidor indisponível). A câmera funciona; a leitura do QR volta quando a conta for verificada.');
  if (estado.sessao === 'verificando') return status(camera ? 'Prévia da câmera ativa. Verificando sua conta para ler o QR…' : 'Toque em INICIAR CÂMERA para começar.');
  if (avisoLeitor) return status(avisoLeitor);
  status(camera ? 'Preparando a leitura do QR…' : 'Inicie a câmera e aponte para o QR do baú da sua conta.');
}
let avisoLeitor = '';

function sincronizarLeitura() {
  const deveLer = estado.sessao === 'conta' && estado.camera === 'ativa' && leitor && !document.hidden;
  if (deveLer && estado.leitura !== 'ativa') { leitor.ativar(); estado.leitura = 'ativa'; }
  else if (!deveLer && estado.leitura === 'ativa') { leitor?.suspender(); estado.leitura = 'desligada'; }
  atualizar();
}

function encerrarLeitor() {
  geracao++; preparando = null;
  leitor?.destruir(); leitor = null; estado.leitura = 'desligada';
}

// Cria o leitor da conta atual (Three.js, jsQR e baú são baixados só aqui).
function prepararLeitor(user) {
  if (leitor?.userId === user.id) return;
  if (preparando) return;
  encerrarLeitor();
  const minha = ++geracao;
  preparando = import('./ra-leitor.js').then(({ criarLeitor }) => criarLeitor({
    user, video: previa.video, container: $('#ar'),
    ui: {
      status: texto => { if (minha === geracao) status(texto); },
      progresso: texto => { if (minha === geracao) PROGRESSO.textContent = texto; },
      sessaoPerdida: () => { if (minha === geracao) verificarSessao(true); },
    },
  })).then(novo => {
    if (minha !== geracao) { novo.destruir(); return; }   // conta mudou enquanto carregava
    leitor = novo; preparando = null; avisoLeitor = ''; sincronizarLeitura();
  }).catch(error => {
    if (minha !== geracao) return;
    preparando = null; console.error(error);
    avisoLeitor = error?.code === 'webgl'
      ? 'Este navegador não conseguiu iniciar gráficos 3D (WebGL), necessários para o baú. A prévia da câmera, a casa e o Álbum continuam disponíveis.'
      : `Não foi possível preparar a leitura do QR: ${error.message}`;
    atualizar();
    if (error?.code === 'webgl' && !$('#status a')) {
      const link = document.createElement('a'); link.href = '/?album=1'; link.textContent = ' Abrir o Álbum'; STATUS.append(link);
    }
  });
}

// Sessão: 200 = conta; 401 = visitante (normal); outro erro = API indisponível.
async function verificarSessao(forcar = false) {
  const agora = Date.now();
  if (!forcar && agora - ultimaVerificacao < 4000) return;   // foco/visibilidade: sem polling
  ultimaVerificacao = agora;
  let user = null, resultado;
  try { user = await api('/auth/me'); resultado = 'conta'; }
  catch (error) { resultado = error.status === 401 ? 'visitante' : 'indisponivel'; }
  if (resultado === 'conta') {
    if (usuario && usuario.id !== user.id) encerrarLeitor();   // outra conta: nada da anterior fica
    usuario = user; estado.sessao = 'conta';
    if (!leitor || leitor.userId !== user.id) { avisoLeitor = ''; PROGRESSO.textContent = 'CARREGANDO SUA COLEÇÃO…'; }
    prepararLeitor(user);
  } else {
    // Sessão encerrada/expirada ou não verificável: para a leitura e novas aberturas.
    usuario = null; estado.sessao = resultado; encerrarLeitor();
  }
  sincronizarLeitura();
}

startButton.addEventListener('click', async () => {
  if (estado.camera === 'pedindo' || estado.camera === 'ativa') return;
  estado.camera = 'pedindo'; atualizar();
  try {
    await previa.iniciar();
    estado.camera = 'ativa'; avisoCamera = '';
    previa.stream?.getVideoTracks().forEach(track => track.addEventListener('ended', () => {
      estado.camera = 'parada'; sincronizarLeitura();
    }, { once: true }));
  } catch (error) {
    if (error?.name === 'AbortError' && previa.encerrada) return;
    console.warn('Câmera:', error?.name, error?.message);
    const { tipo, mensagem } = erroDeCamera(error);
    estado.camera = 'falha'; avisoCamera = mensagem; html.dataset.erroCamera = tipo;
  }
  sincronizarLeitura();
});

$('#verificarConta').addEventListener('click', () => verificarSessao(true));
// Volta de um login em outra aba/janela ou ao app: revalida (com intervalo mínimo).
window.addEventListener('focus', () => verificarSessao());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) verificarSessao();
  sincronizarLeitura();
});
window.addEventListener('pagehide', () => { encerrarLeitor(); previa.encerrar(); estado.camera = 'parada'; marcar(); });
window.addEventListener('pageshow', event => { if (event.persisted) window.location.reload(); });

// Se a permissão já foi negada antes, avisa antes do toque (o botão continua disponível).
permissaoDaCamera().then(permissao => {
  if (permissao === 'denied' && estado.camera === 'parada') { html.dataset.permissao = 'negada'; }
});

marcar(); atualizar();
verificarSessao(true);
