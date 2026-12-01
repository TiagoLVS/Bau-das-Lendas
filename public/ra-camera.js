// Prévia da câmera: só o vídeo. Não lê QR, não usa WebGL e não depende da API nem da conta.
// Permissão da câmera (navegador) e sessão (site) são coisas diferentes: qualquer pessoa pode
// ver a prévia; a leitura do QR e o baú ficam em ra-leitor.js e só existem com sessão válida.

// Traduz os erros de getUserMedia em estados distintos (e uma mensagem para a pessoa).
export function erroDeCamera(error) {
  const nome = error?.name || '';
  if (nome === 'ContextoInseguro') return { tipo: 'inseguro', mensagem: 'A câmera só funciona em endereço seguro (HTTPS ou localhost). Abra o site por HTTPS.' };
  if (nome === 'NotAllowedError' || nome === 'SecurityError' || nome === 'PermissionDeniedError')
    return { tipo: 'negada', mensagem: 'Permissão da câmera negada. Libere a câmera nas permissões do navegador (ícone ao lado do endereço) e toque em TENTAR NOVAMENTE.' };
  if (nome === 'NotFoundError' || nome === 'DevicesNotFoundError')
    return { tipo: 'ausente', mensagem: 'Nenhuma câmera foi encontrada neste aparelho. Suas cartas continuam disponíveis no Álbum.' };
  if (nome === 'OverconstrainedError' || nome === 'ConstraintNotSatisfiedError')
    return { tipo: 'incompativel', mensagem: 'A câmera deste aparelho não aceitou a configuração pedida. Toque em TENTAR NOVAMENTE.' };
  if (nome === 'NotReadableError' || nome === 'TrackStartError' || nome === 'AbortError')
    return { tipo: 'ocupada', mensagem: 'Não foi possível acessar a câmera: ela pode estar em uso por outro aplicativo. Feche-o e toque em TENTAR NOVAMENTE.' };
  return { tipo: 'falha', mensagem: `Não foi possível iniciar a câmera${error?.message ? `: ${error.message}` : '.'}` };
}

export class PreviaCamera {
  constructor(container) {
    this.video = document.createElement('video');
    this.video.muted = true; this.video.playsInline = true; this.video.autoplay = true;
    this.video.setAttribute('playsinline', ''); this.video.setAttribute('muted', '');
    this.video.setAttribute('aria-hidden', 'true'); this.video.className = 'ritual-camera';
    container.append(this.video);
    this.stream = null; this.pedido = null; this.encerrada = false;
    this.aoVisibilidade = () => {
      if (!this.stream) return;
      if (document.hidden) this.video.pause(); else this.video.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', this.aoVisibilidade);
  }

  get ativa() { return Boolean(this.stream); }

  // Uma solicitação por vez: cliques repetidos esperam a mesma resposta do navegador.
  iniciar() {
    if (this.stream) return Promise.resolve(this.stream);
    if (this.pedido) return this.pedido;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      const error = Error('Contexto inseguro'); error.name = 'ContextoInseguro';
      return Promise.reject(error);
    }
    const pedir = video => navigator.mediaDevices.getUserMedia({ audio: false, video });
    this.pedido = (async () => {
      let stream;
      try {
        // Traseira quando houver; "ideal" não exige nada que o aparelho não tenha.
        stream = await pedir({ facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } });
      } catch (error) {
        if (error?.name !== 'OverconstrainedError' && error?.name !== 'ConstraintNotSatisfiedError') throw error;
        stream = await pedir(true);           // qualquer câmera disponível
      }
      if (this.encerrada) {                   // a pessoa saiu enquanto o navegador perguntava
        stream.getTracks().forEach(track => track.stop());
        const error = Error('Página encerrada.'); error.name = 'AbortError'; throw error;
      }
      this.stream = stream;
      stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => this.parar(), { once: true }));
      this.video.srcObject = stream;
      await this.video.play().catch(() => {});  // autoplay mudo; alguns navegadores resolvem depois
      return stream;
    })();
    const limpar = () => { this.pedido = null; };
    this.pedido.then(limpar, limpar);
    return this.pedido;
  }

  parar() {
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
    this.video.pause(); this.video.srcObject = null;
  }

  encerrar() {
    this.encerrada = true; this.parar();
    document.removeEventListener('visibilitychange', this.aoVisibilidade);
  }
}

// Estado da permissão, quando o navegador informa ('granted' | 'denied' | 'prompt' | null).
export async function permissaoDaCamera() {
  try { return (await navigator.permissions?.query({ name: 'camera' }))?.state ?? null; }
  catch { return null; }
}
