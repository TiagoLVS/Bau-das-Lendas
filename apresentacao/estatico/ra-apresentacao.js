// Câmera do MODO DE APRESENTAÇÃO. Roda num iframe da mesma origem, dentro da página principal da
// apresentação, que é a dona da coleção (só em memória, src/apresentacao/). Aqui ficam apenas a
// câmera, a leitura do QR e a animação do baú (os mesmos ra-camera.js e ra-leitor.js do site normal).
//  - Nenhuma chamada a /api, conta, cookie de sessão ou armazenamento do navegador.
//  - Cada toque em ABRIR BAÚ gera uma chave; a página principal sorteia no máximo uma vez por chave.
//  - Mensagens: só da janela-mãe e da mesma origem, com formato conferido; respostas de uma rodada
//    anterior (antes de "Reiniciar apresentação") são descartadas.
import { APRESENTACAO } from './modo.js';
import { PreviaCamera, erroDeCamera } from './ra-camera.js';

const $ = (selector) => document.querySelector(selector);
const html = document.documentElement;
const ORIGEM = window.location.origin;
const pai = window.parent;

function dentroDaApresentacao() {
  if (!APRESENTACAO || pai === window) return false;
  try { return pai.location.origin === ORIGEM; } catch { return false; }
}
// Aberta fora da página da apresentação (ou num build normal): não liga câmera nem leitor.
if (!dentroDaApresentacao()) {
  $('#isolada').hidden = false; html.dataset.camera = 'isolada';
  await new Promise(() => {});
}
$('#hud').hidden = false;

const STATUS = $('#status'), PROGRESSO = $('#progress');
const startButton = $('#start'), reiniciarButton = $('#reiniciarCamera');
const TOTAL = 60;
const CHAVE = /^[A-Za-z0-9-]{8,64}$/;
const estado = { camera: 'parada', leitura: 'desligada' };
let rodada = 0;                                  // dada pela página principal; 0 = ainda sem resposta
let progresso = { total: TOTAL, obtained: 0, remaining: TOTAL, complete: false };
let ultimaCarta = null;
let leitor = null, preparando = null, geracao = 0, avisoCamera = '', avisoLeitor = '';
const pendentes = new Map();                     // chave da abertura → { resolve, reject, rodada, limite, promessa }
let conectar;
const conectada = new Promise(resolve => { conectar = resolve; });
const previa = new PreviaCamera($('#ar'));

const enviar = (tipo, dados = {}) => pai.postMessage({ bau: true, tipo, ...dados }, ORIGEM);
const status = texto => { STATUS.textContent = texto; };
const progressoValido = p => Boolean(p) && p.total === TOTAL && Number.isInteger(p.obtained) && p.obtained >= 0
  && p.obtained <= TOTAL && typeof p.complete === 'boolean';
const cartaValida = c => c === null || (Boolean(c) && typeof c.id === 'string' && typeof c.nome === 'string' && Number.isInteger(c.numero));

function marcar() {
  html.dataset.camera = estado.camera; html.dataset.leitura = estado.leitura;
  html.dataset.rodada = String(rodada); html.dataset.cartas = String(progresso.obtained);
}
function mostrarProgresso() {
  PROGRESSO.textContent = `${progresso.obtained} / ${TOTAL} REGISTROS DESCOBERTOS`;
  reiniciarButton.hidden = !progresso.complete;
  marcar();
}

// Fonte de dados do leitor na apresentação (ra-leitor.js, opção `apresentacao`).
const fonte = {
  progresso: () => conectada.then(() => progresso),
  sortear(chave) {
    if (!CHAVE.test(chave)) return Promise.reject(Error('Abertura inválida.'));
    if (!rodada) return Promise.reject(Error('A apresentação ainda não respondeu.'));
    const anterior = pendentes.get(chave);
    if (anterior) return anterior.promessa;
    let resolve, reject;
    const promessa = new Promise((ok, falha) => { resolve = ok; reject = falha; });
    const limite = setTimeout(() => { pendentes.delete(chave); reject(Error('A apresentação não respondeu.')); }, 8000);
    pendentes.set(chave, { resolve, reject, rodada, limite, promessa });
    enviar('sortear', { chave, rodada });
    return promessa;
  },
};
function encerrarPendentes(motivo) {
  for (const pendente of pendentes.values()) { clearTimeout(pendente.limite); pendente.reject(Error(motivo)); }
  pendentes.clear();
}

window.addEventListener('message', evento => {
  if (evento.origin !== ORIGEM || evento.source !== pai) return;
  const dados = evento.data;
  if (!dados || dados.bau !== true || typeof dados.tipo !== 'string') return;
  if (dados.tipo === 'estado' && Number.isInteger(dados.rodada) && dados.rodada > 0 && progressoValido(dados.progresso)) {
    if (rodada && dados.rodada !== rodada) return reiniciarAqui(dados.rodada, dados.progresso);
    rodada = dados.rodada; progresso = dados.progresso; mostrarProgresso(); conectar();
  } else if (dados.tipo === 'sorteio' && typeof dados.chave === 'string' && dados.rodada === rodada
    && dados.resultado && cartaValida(dados.resultado.legend) && progressoValido(dados.resultado.progress)) {
    const pendente = pendentes.get(dados.chave);
    if (!pendente || pendente.rodada !== rodada) return;      // resposta atrasada ou desconhecida
    pendentes.delete(dados.chave); clearTimeout(pendente.limite);
    progresso = dados.resultado.progress;
    if (dados.resultado.legend) ultimaCarta = dados.resultado.legend;
    mostrarProgresso();
    pendente.resolve(dados.resultado);
  } else if (dados.tipo === 'reiniciada' && Number.isInteger(dados.rodada) && dados.rodada > 0
    && dados.rodada !== rodada && progressoValido(dados.progresso)) {
    reiniciarAqui(dados.rodada, dados.progresso);   // aviso repetido da mesma rodada: ignorado
  } else if (dados.tipo === 'encerrar') {
    encerrar();
  }
});

// "Reiniciar apresentação": coleção, abertura pendente e animação em andamento descartadas.
function reiniciarAqui(novaRodada, novoProgresso) {
  rodada = novaRodada; progresso = novoProgresso; ultimaCarta = null;
  leitor?.reiniciar(progresso);
  encerrarPendentes('Apresentação reiniciada.');
  mostrarProgresso(); conectar();
  if (estado.leitura !== 'ativa') atualizar();
}

function atualizar() {
  marcar();
  const falhaDoLeitor = html.dataset.leitor === 'falha';
  startButton.hidden = estado.camera === 'ativa' && !falhaDoLeitor;
  startButton.disabled = estado.camera === 'pedindo';
  startButton.textContent = estado.camera === 'falha' || falhaDoLeitor ? 'TENTAR NOVAMENTE' : 'INICIAR CÂMERA';
  if (estado.camera === 'pedindo') return status('Aguardando você permitir o uso da câmera no navegador…');
  if (estado.camera === 'falha') return status(avisoCamera);
  if (estado.leitura === 'ativa') return;          // o leitor informa QR reconhecido, baú etc.
  if (avisoLeitor) return status(avisoLeitor);
  if (estado.camera === 'ativa') return status('Preparando a leitura do QR…');
  status('Toque em INICIAR CÂMERA e aponte para o QR da apresentação.');
}

function sincronizarLeitura() {
  const deveLer = estado.camera === 'ativa' && leitor && !document.hidden;
  if (deveLer && estado.leitura !== 'ativa') { leitor.ativar(); estado.leitura = 'ativa'; }
  else if (!deveLer && estado.leitura === 'ativa') { leitor?.suspender(); estado.leitura = 'desligada'; }
  atualizar();
}

function encerrarLeitor() {
  geracao++; preparando = null;
  leitor?.destruir(); leitor = null; estado.leitura = 'desligada';
}

// Three.js, jsQR e o baú só são baixados depois do toque em INICIAR CÂMERA.
function prepararLeitor() {
  if (leitor || preparando) return;
  const minha = ++geracao;
  html.dataset.leitor = 'carregando'; avisoLeitor = '';
  preparando = import('./ra-leitor.js').then(({ criarLeitor }) => criarLeitor({
    user: { id: 'apresentacao' }, video: previa.video, container: $('#ar'), apresentacao: fonte,
    ui: {
      status: texto => { if (minha === geracao) status(texto); },
      progresso: texto => { if (minha === geracao) PROGRESSO.textContent = texto; },
      sessaoPerdida() {},
    },
  })).then(novo => {
    if (minha !== geracao) { novo.destruir(); return; }      // câmera fechada enquanto carregava
    leitor = novo; preparando = null; html.dataset.leitor = 'pronto'; sincronizarLeitura();
  }).catch(error => {
    if (minha !== geracao) return;
    preparando = null; html.dataset.leitor = 'falha'; console.error(error);
    avisoLeitor = error?.code === 'webgl'
      ? 'Este navegador não conseguiu iniciar gráficos 3D (WebGL), necessários para o baú. O Álbum e a casa continuam disponíveis.'
      : `Não foi possível preparar a leitura do QR: ${error?.message || error}`;
    atualizar();
  });
}

startButton.addEventListener('click', async () => {
  if (estado.camera === 'ativa' && html.dataset.leitor === 'falha') { prepararLeitor(); atualizar(); return; }
  if (estado.camera === 'pedindo' || estado.camera === 'ativa') return;
  estado.camera = 'pedindo'; atualizar();
  prepararLeitor();                              // em paralelo com o pedido de permissão
  try {
    await previa.iniciar();
    estado.camera = 'ativa'; avisoCamera = ''; delete html.dataset.erroCamera;
    previa.stream?.getVideoTracks().forEach(track => track.addEventListener('ended', () => {
      estado.camera = 'parada'; sincronizarLeitura();
    }, { once: true }));
  } catch (error) {
    if (error?.name === 'AbortError' && previa.encerrada) return;
    console.warn('Câmera:', error?.name, error?.message);
    const { tipo, mensagem } = erroDeCamera(error);
    estado.camera = 'falha'; avisoCamera = mensagem; html.dataset.erroCamera = tipo;
    encerrarLeitor(); delete html.dataset.leitor;   // sem câmera, nada de cena 3D parada na memória
  }
  sincronizarLeitura();
});

// Saída da câmera (Álbum, Início, casa): libera stream, leitor, cena 3D e listeners. A página
// principal dispara 'bau-encerrar' antes de remover o iframe; 'pagehide' cobre o resto.
function encerrar() {
  encerrarLeitor(); previa.encerrar(); estado.camera = 'parada';
  encerrarPendentes('Câmera fechada.'); marcar();
}
document.addEventListener('visibilitychange', sincronizarLeitura);
window.addEventListener('pagehide', encerrar);
window.addEventListener('bau-encerrar', encerrar);
$('#home').addEventListener('click', () => enviar('fechar'));
$('#fecharCarta').addEventListener('click', () => enviar('fechar'));
// Etapa 13.1: avisa a página quando a carta revelada abre/fecha. Em paisagem baixa a página sobrepõe
// a câmera ao cabeçalho enquanto a carta está aberta (mesma área útil da carta do Álbum).
{
  const painel = $('#rewardOverlay');
  let aberta = !painel.hidden;
  new MutationObserver(() => {
    if (aberta === !painel.hidden) return;
    aberta = !painel.hidden; enviar('recompensa', { aberta });
  }).observe(painel, { attributes: true, attributeFilter: ['hidden'] });
}
$('#verNoAlbum').addEventListener('click', () => enviar('abrir-album', { carta: ultimaCarta?.id ?? null }));
reiniciarButton.addEventListener('click', () => enviar('reiniciar'));

mostrarProgresso(); atualizar();
enviar('camera-pronta');
