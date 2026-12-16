import * as THREE from 'three';
import { estimateQrPose, lerQrDoBau } from './qr-pose.js';
import { BASE } from './caminhos.js';

// Detector do QR do baú da conta (um por conta). Não usa imagem MIND, plano invisível ou alvo extra.
// `codigo` = código do QR da conta logada: só esse QR vira alvo do baú. O QR de teste, o QR de
// outra conta, o QR da apresentação e QRs desconhecidos são avisados (onTeste / onOutraConta /
// onApresentacao / onDesconhecido), mas nunca posicionam nem abrem o baú. No modo de apresentação
// (`alvoApresentacao = true`, só no build da apresentação) o alvo passa a ser o QR de apresentação.
// A pose é estimada dos quatro cantos; validação física está descrita em docs/VALIDACAO-VISUAL.md.
// Vídeo e leitura são separados: com `video` (a prévia já aberta por ra-camera.js) o rastreador
// só lê os quadros entre startScanning() e stopScanning() e nunca pede a câmera nem a encerra.
// Sem `video`, start() abre a câmera e começa a ler (uso antigo, mantido nos testes).
export class QRTrackerThree {
  constructor({ container, decoder = globalThis.jsQR, video = null }) {
    if (typeof decoder !== 'function') throw Error('O leitor de QR não carregou. Recarregue a página.');
    this.container = container; this.decoder = decoder;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, .01, 150);
    // Aparelhos modestos: sem antialias e pixel ratio 1 (o vídeo da câmera já é a maior parte da tela).
    const nav = globalThis.navigator || {};
    this.modest = (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 4;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: !this.modest, alpha: true, powerPreference: 'low-power' });
    } catch (cause) {
      const error = Error('WebGL indisponível neste navegador.'); error.code = 'webgl'; error.cause = cause;
      throw error;
    }
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.modest ? 1 : 1.5));
    this.contextLost = false;
    this.onContextLost = event => { event.preventDefault(); this.contextLost = true; this.onStatus?.('Os gráficos 3D foram interrompidos pelo aparelho. Aguarde ou recarregue a página.'); };
    this.onContextRestored = () => { this.contextLost = false; this.poseVersion++; this.onStatus?.(''); };
    this.renderer.domElement?.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement?.addEventListener('webglcontextrestored', this.onContextRestored);
    this.renderer.setClearColor(0x000000, 0);
    this.ownsVideo = !video;
    this.video = video || document.createElement('video');
    if (this.ownsVideo) {
      this.video.muted = true; this.video.playsInline = true; this.video.autoplay = true;
      this.video.setAttribute('playsinline', ''); this.video.setAttribute('aria-hidden', 'true');
      this.video.className = 'ritual-camera';
    }
    this.canvas = document.createElement('canvas');
    this.context = this.canvas.getContext('2d', { willReadFrequently: true });
    this.anchor = { group: new THREE.Group(), onTargetFound: null, onTargetLost: null };
    this.anchor.group.visible = false; this.scene.add(this.anchor.group);
    if (this.ownsVideo) container.append(this.video, this.renderer.domElement);
    else container.append(this.renderer.domElement);
    this.found = false; this.hits = 0; this.lastScan = 0; this.lastFound = 0;
    this.codigo = null; this.alvoApresentacao = false;
    this.onTeste = null; this.onOutraConta = null; this.onApresentacao = null; this.onDesconhecido = null;
    // poseVersion muda a cada pose nova/perda do alvo: a página só redesenha nesses momentos.
    // scanInterval começa em 100 ms e só aumenta se a leitura estiver custando caro no aparelho
    // (a resolução analisada continua a mesma, para não piorar o reconhecimento).
    this.poseVersion = 0; this.scanInterval = 100; this.scanCost = 0;
    this.resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;
      this.renderer.setSize(width, height); this.poseVersion++;
      const vw = this.video.videoWidth || width, vh = this.video.videoHeight || height;
      const focal = vh / (2 * Math.tan(Math.PI/6)) * Math.max(width/vw, height/vh);
      this.camera.fov = 2*Math.atan(height/(2*focal))*180/Math.PI;
      this.camera.aspect = width/height; this.camera.updateProjectionMatrix();
    };
    this.onVisibility = () => {
      if (document.hidden) { this.loseTarget(); if (this.ownsVideo) this.video.pause(); }
      else if (this.running && this.ownsVideo) this.video.play().catch(() => this.stop());
    };
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resize();
  }

  addAnchor() { return this.anchor; }

  async start() {
    if (this.running) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
      throw Error('Abra o site por HTTPS em um navegador com acesso à câmera.');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      this.video.srcObject = this.stream;
      await this.video.play();
      this.startScanning();
    } catch (error) { this.stop(); throw error; }
  }

  // Lê os quadros do vídeo (que já precisa estar tocando). Só é chamado com sessão confirmada.
  startScanning() {
    if (this.running) return;
    this.resize(); this.running = true; this.scans = this.scans || 0;
    const scan = now => {
      if (!this.running) return;
      if (!document.hidden && this.video.readyState >= 2 && now-this.lastScan >= this.scanInterval) {
        this.lastScan = now;
        const clock = globalThis.performance || Date;
        const begin = clock.now();
        try { this.scanFrame(now); } catch { this.loseTarget(); }
        this.adaptScan(clock.now() - begin);
      }
      this.frame = requestAnimationFrame(scan);
    };
    this.frame = requestAnimationFrame(scan);
  }

  stopScanning() {
    this.running = false; cancelAnimationFrame(this.frame); this.loseTarget();
  }

  // Média móvel do custo de leitura: 100 ms (até 10 leituras/s) em aparelhos rápidos,
  // até 200 ms quando cada leitura passa de ~45 ms, para a interface não travar.
  adaptScan(cost) {
    this.scanCost = this.scanCost ? this.scanCost * .8 + cost * .2 : cost;
    this.scanInterval = this.scanCost > 70 ? 200 : this.scanCost > 45 ? 150 : 100;
  }

  scanFrame(now) {
    const video = this.video;
    this.scans = (this.scans || 0) + 1;   // diagnóstico: quantos quadros foram analisados
    const factor = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth*factor), height = Math.round(video.videoHeight*factor);
    if (!width || !height) return;
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
    this.context.drawImage(video,0,0,width,height);
    const pixels = this.context.getImageData(0,0,width,height);
    const result = this.decoder(pixels.data,width,height,{ inversionAttempts: 'dontInvert' });
    let pose = null;
    const lido = result ? lerQrDoBau(result.data, window.location.origin, BASE) : null;
    // Alvo do baú: no site normal, só o QR da conta logada; no modo de apresentação, só o QR de
    // apresentação (alvoApresentacao). Os demais são avisados e nunca posicionam nem abrem o baú.
    const alvo = this.alvoApresentacao ? lido?.tipo === 'apresentacao'
      : Boolean(lido?.tipo === 'conta' && this.codigo && lido.codigo === this.codigo);
    if (lido?.tipo === 'teste') this.onTeste?.(now);
    else if (lido?.tipo === 'conta' && !alvo) this.onOutraConta?.(now);
    else if (lido?.tipo === 'apresentacao' && !alvo) this.onApresentacao?.(now);
    else if (result && !lido) this.onDesconhecido?.(now);
    if (alvo) {
      const l = result.location;
      pose = estimateQrPose([l.topLeftCorner,l.topRightCorner,l.bottomRightCorner,l.bottomLeftCorner],width,height);
    }
    if (pose) {
      const matrix = new THREE.Matrix4().fromArray(pose);
      const position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
      matrix.decompose(position,rotation,scale);
      const group = this.anchor.group;
      if (!this.found) { group.position.copy(position); group.quaternion.copy(rotation); }
      else { group.position.lerp(position,.55); group.quaternion.slerp(rotation,.55); }
      this.lastFound = now; this.hits++; this.poseVersion++;
      if (this.hits >= 2 && !this.found) {
        this.found = true; group.visible = true; this.anchor.onTargetFound?.();
      }
    } else {
      this.hits = 0;
      if (now-this.lastFound > 350) this.loseTarget();
    }
  }

  loseTarget() {
    this.hits = 0; this.anchor.group.visible = false;
    if (this.found) { this.found = false; this.poseVersion++; this.anchor.onTargetLost?.(); }
  }

  stop() {
    this.stopScanning();
    if (!this.ownsVideo) return;          // a prévia (ra-camera.js) é dona do stream
    this.stream?.getTracks().forEach(track => track.stop());
    this.video.srcObject = null;
  }

  dispose() {
    this.stop(); this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize',this.resize);
    this.renderer.domElement?.removeEventListener('webglcontextlost',this.onContextLost);
    this.renderer.domElement?.removeEventListener('webglcontextrestored',this.onContextRestored);
    document.removeEventListener('visibilitychange',this.onVisibility);
    this.scene.traverse(object => {
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.filter(Boolean).forEach(material => { material.map?.dispose(); material.dispose(); });
    });
    this.renderer.dispose();
    if (this.ownsVideo) this.container.replaceChildren(); else this.renderer.domElement?.remove();
  }
}
