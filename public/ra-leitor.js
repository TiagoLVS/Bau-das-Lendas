// Leitor do QR do baú da conta + baú 3D + sorteio. Só é importado por ra.js depois que /auth/me confirma a
// sessão; visitantes nunca baixam Three.js, jsQR nem o baú. Usa o vídeo da prévia já aberta.
// Ciclo: criarLeitor() → ativar() (lê QR e desenha) ⇄ suspender() → destruir().
import * as THREE from 'three';
import { QRTrackerThree } from '/qr-tracker.js';
import { api } from '/api.js';
import { legendImages } from '/legend-images.js';

const $ = (selector) => document.querySelector(selector);
const flipLabels = ['FACE 1 DE 3 · FRENTE E ATRIBUTOS', 'FACE 2 DE 3 · HISTÓRIA DA LENDA', 'FACE 3 DE 3 · VERSO DA COLEÇÃO'];

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
}
function clamp01(value) { return Math.max(0, Math.min(1, value)); }
const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

// jsQR (decodificador) só é baixado quando a leitura vai de fato acontecer.
function carregarJsQR() {
  if (typeof globalThis.jsQR === 'function') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/vendor/jsQR.js';
    script.onload = () => resolve();
    script.onerror = () => reject(Error('O leitor de QR não carregou. Recarregue a página.'));
    document.head.append(script);
  });
}

// Baú exportado de bau.blend (public/modelos/bau.glb). Se falhar, usa o baú geométrico.
const CHEST_GLB = '/modelos/bau.glb';
const markChest = kind => { if (document.documentElement) document.documentElement.dataset.bau = kind; };
async function loadChestModel() {
  const { GLTFLoader } = await import('/vendor/addons/loaders/GLTFLoader.js');
  const gltf = await new GLTFLoader().loadAsync(CHEST_GLB);
  const model = gltf.scene;
  const lid = model.getObjectByName('Tampa');
  const clip = gltf.animations.find(item => item.name === 'OpenChest');
  if (!lid || !model.getObjectByName('Base') || !clip) throw Error('Modelo do baú incompleto.');
  // Sem mapa de ambiente (caro em aparelhos antigos), metais muito altos ficam quase pretos.
  model.traverse(object => {
    if (object.isMesh && object.material?.isMeshStandardMaterial) object.material.metalness = Math.min(object.material.metalness, .35);
  });
  return { model, lid, clip };
}
function easeOutCubic(t) { return 1 - Math.pow(1 - clamp01(t), 3); }
function makeFace(entry, stage) {
  const n = String(entry.numero).padStart(3,'0');
  const origin = escapeHtml(entry.origem || 'Origem em revisão');
  const name = escapeHtml(entry.nome);
  if (stage === 0) {
    const path = /^\/lendas\/[\w.-]+$/.test(entry.imagem || '') ? entry.imagem : '';
    const image = legendImages.find(art => art.id === entry.id && art.src);
    const src = image?.src || path;
    const art = src ? `<img src="${escapeHtml(src)}" srcset="${escapeHtml(image?.srcSet || '')}" sizes="(max-width:600px) 72vw, 275px" decoding="async" alt="Ilustração de ${name}" />` : '<span class="placeholderSymbol" aria-hidden="true">✦</span>';
    const threat = entry.ameaca == null ? '—' : `${Number(entry.ameaca)}/100`;
    const encounter = entry.encontro == null ? '—' : `${Number(entry.encontro)}/10`;
    return `<div class="faceContent">
      <div class="cardTop"><span>BAÚ DAS LENDAS</span><span>${n} / 060</span></div>
      <div class="cardArtwork">${art}</div>
      <h3 class="cardName">${name}</h3>
      <div class="cardOrigin">${origin}</div>
      <div class="cardStats"><span>AMEAÇA (JOGO)<b>${escapeHtml(threat)}</b></span><span>ENCONTRO (FICÇÃO)<b>${escapeHtml(encounter)}</b></span></div>
    </div>`;
  }
  if (stage === 1) {
    return `<div class="faceContent">
      <div class="cardTop"><span>DOSSIÊ DA LENDA</span><span>${n} / 060</span></div>
      <h3 class="dossierTitle">${name}</h3><div class="dossierSub">${origin}</div>
      <div class="textContent">${escapeHtml(entry.historia || 'História ainda em preparação.')}</div>
      <div class="cardTop"><span>RELATO · VERSÃO EM REVISÃO</span><span>02/03</span></div>
    </div>`;
  }
  return `<div class="faceContent rear">
    <div class="cardTop" style="position:absolute;top:19px;left:19px;right:19px"><span>ARQUIVO DAS SOMBRAS</span><span>${n}/060</span></div>
    <span class="rearSigil" aria-hidden="true">✦</span>
    <h3 class="rearTitle">BAÚ<br>DAS LENDAS</h3>
    <div class="rearDetails">TERCEIRA FACE · VERSO<br>UMA HISTÓRIA NÃO DEVE SER ESQUECIDA</div>
    <div class="cardTop" style="position:absolute;bottom:19px;left:19px;right:19px"><span>COLEÇÃO 2026</span><span>03/03</span></div>
  </div>`;
}
function setFace(element, entry, stage) {
  element.innerHTML = makeFace(entry, stage);
  element.querySelectorAll('img').forEach(image => image.addEventListener('error', () => {
    const fallback = document.createElement('span');
    fallback.className = 'placeholderSymbol';
    fallback.textContent = '✦';
    fallback.setAttribute('role', 'img');
    fallback.setAttribute('aria-label', `Imagem indisponível: ${entry.nome}`);
    image.replaceWith(fallback);
  }, { once: true }));
}
function drawCanvasCard(ctx, item) {
  ctx.clearRect(0,0,512,724);
  const grad = ctx.createLinearGradient(0,0,0,724);
  grad.addColorStop(0,'#24141b'); grad.addColorStop(1,'#090b10');
  ctx.fillStyle=grad;ctx.fillRect(0,0,512,724);
  ctx.strokeStyle='#a56a70';ctx.lineWidth=12;ctx.strokeRect(18,18,476,688);
  ctx.strokeStyle='#5e4248';ctx.lineWidth=3;ctx.strokeRect(37,37,438,650);
  ctx.fillStyle='#c7ada7';ctx.font='23px Georgia';ctx.textAlign='center';
  ctx.fillText('BAÚ DAS LENDAS',256,105);
  ctx.fillStyle='#a05b61';ctx.font='165px Georgia';ctx.fillText('✦',256,334);
  ctx.fillStyle='#eadcd5';ctx.font='bold 34px Georgia';
  const words=item.nome.toUpperCase().split(/\s+/);
  const lines=[''];
  for (const word of words) {
    const last=lines.length-1;
    const test=(lines[last]+' '+word).trim();
    if (ctx.measureText(test).width>425 && lines[last]) lines.push(word);
    else lines[last]=test;
  }
  lines.slice(0,3).forEach((line,index)=>ctx.fillText(line,256,478+index*49));
  ctx.font='20px Georgia';ctx.fillStyle='#caa5a0';
  ctx.fillText(`${String(item.numero).padStart(3,'0')} / 060`,256,650);
}

// ui: { status(texto), progresso(texto), sessaoPerdida() }
export async function criarLeitor({ user, video, container, ui }) {
  // Código do QR desta conta (o servidor confere o mesmo código no sorteio).
  const [{ token: codigoDaConta }] = await Promise.all([api('/qr'), carregarJsQR()]);
  const sinal = new AbortController();           // remove todos os listeners em destruir()
  const on = (alvo, evento, fn) => alvo.addEventListener(evento, fn, { signal: sinal.signal });
  let vivo = true, ativo = false;                // respostas que chegam depois de destruir() são ignoradas

  // Guarda só a chave da abertura pendente (por conta), nunca a coleção nem o token.
  const pendingStorage = `bau-pending-draw:${user.id}`;
  let openingKey = null;
  try { openingKey = sessionStorage.getItem(pendingStorage); } catch { /* chave em memória */ }
  let progress = null;
  let current=null, phase='idle', detected=false;
  let freshScanRequired=false, hasSeenTargetAway=false, openingAt=0;
  let flipStage=0, flipTurns=0;
  const rotor=$('#cardRotor'), reward=$('#rewardOverlay'), stage=$('#cardStage');
  const faceA=$('#faceA'), faceB=$('#faceB');
  const openButton=$('#openChest'), rescanButton=$('#rescanButton');
  const status = texto => { if (vivo && ativo) ui.status(texto); };

  function updateProgress() { if (progress) ui.progresso(`${progress.obtained} / 60 REGISTROS DESCOBERTOS`); }
  // Cota do dia: decidida pelo servidor (/draws/status, 409 do sorteio); o relógio do aparelho
  // só formata a data recebida, no fuso informado pelo servidor.
  let dia = null;
  const NOMES_RARIDADE = { comum: 'Carta comum', rara: 'Carta rara', lendaria: 'Carta lendária' };
  function proximaAbertura() {
    const quando = dia?.next_draw_at ? new Date(dia.next_draw_at) : null;
    if (!quando || Number.isNaN(quando.getTime())) return 'Você já recebeu a carta de hoje. Volte amanhã.';
    const fuso = dia.timezone || 'America/Sao_Paulo';
    const data = quando.toLocaleDateString('pt-BR', { timeZone: fuso, day: '2-digit', month: '2-digit' });
    const hora = quando.toLocaleTimeString('pt-BR', { timeZone: fuso, hour: '2-digit', minute: '2-digit' });
    return `Você já recebeu a carta de hoje. A próxima abertura fica disponível em ${data}, às ${hora} (horário de Brasília).`;
  }
  // Consulta pontual (criação, "escanear novamente" ou horário informado já passou); sem polling.
  let consultando = false;
  function consultarDia() {
    if (consultando) return;
    consultando = true;
    api('/draws/status').then(estado => { if (!vivo) return; dia = estado; showReady(); })
      .catch(() => {}).finally(() => { consultando = false; });
  }
  const semCotaHoje = () => Boolean(dia && !dia.available && !dia.complete) && !openingKey;
  // Reconsulta automática no máximo 1 vez por minuto: se o relógio do aparelho estiver adiantado
  // em relação ao servidor, isso evita uma sequência de pedidos.
  let ultimaConsultaAuto = -Infinity;
  consultarDia();
  api('/album/progress').then(latest => { if (!vivo) return; progress = latest; updateProgress(); })
    .catch(() => { if (vivo) ui.progresso('PROGRESSO INDISPONÍVEL NO MOMENTO'); });

  const tracker=new QRTrackerThree({container, video});
  tracker.codigo = codigoDaConta;
  const {renderer,scene,camera}=tracker;
  // QR de teste: confirma a leitura (tempo até a 1ª leitura e quantas por segundo); nunca abre o baú.
  const teste = { primeira: 0, leituras: [], inicio: 0, aviso: 0 };
  tracker.onTeste = now => {
    if (!ativo || phase === 'reward' || phase === 'opening' || phase === 'requesting') return;
    if (!teste.primeira) teste.primeira = Math.max(1, Math.round(now - teste.inicio));
    teste.leituras.push(now); while (teste.leituras.length && now - teste.leituras[0] > 2000) teste.leituras.shift();
    document.documentElement.dataset.qrTeste = String((Number(document.documentElement.dataset.qrTeste) || 0) + 1);
    if (now - teste.aviso < 400) return;
    teste.aviso = now; openButton.hidden = true;
    const porSegundo = (teste.leituras.length / 2).toFixed(1);
    status(`QR de teste lido ✓ — primeira leitura ${teste.primeira} ms após ligar a leitura; ${porSegundo} leituras por segundo agora. Este QR só testa a câmera: para abrir o baú, use o QR da sua conta.`);
  };
  let avisoOutra = 0;
  tracker.onOutraConta = now => {
    if (!ativo || now - avisoOutra < 1500 || phase === 'reward' || phase === 'opening' || phase === 'requesting') return;
    avisoOutra = now; document.documentElement.dataset.qrOutraConta = '1';
    if (!detected) status('Este QR do baú é de outra conta. Aponte para o QR da sua conta (Minha conta → Meu QR do baú).');
  };
  tracker.onStatus=message=>{ if(message) status(message); else showReady(); };
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const anchor=tracker.addAnchor(0), root=anchor.group;
  scene.add(new THREE.AmbientLight(0xffffff,1.2));
  const light=new THREE.DirectionalLight(0xf4c6b4,2.1);light.position.set(2,3,5);scene.add(light);
  const rim=new THREE.DirectionalLight(0x8a839f,1.0);rim.position.set(-3,-1,3);scene.add(rim);
  const innerGlow=new THREE.PointLight(0xdf4157,0,.95);innerGlow.position.set(0,.28,.2);root.add(innerGlow);

  const madeira=new THREE.MeshStandardMaterial({color:0x36201f,roughness:.78,metalness:.15});
  const bronze=new THREE.MeshStandardMaterial({color:0x826467,roughness:.42,metalness:.65});
  const lidMat=new THREE.MeshStandardMaterial({color:0x1d171e,roughness:.65,metalness:.2});
  const chest=new THREE.Group();chest.position.set(0,-.12,.16);root.add(chest);
  const geometric=new THREE.Group();chest.add(geometric);
  function box(parent,w,h,d,x,y,z,material) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  box(geometric,.77,.36,.43,0,-.04,0,madeira);
  box(geometric,.8,.045,.46,0,-.19,0,bronze);
  for (const x of [-.31,.31]) box(geometric,.045,.38,.47,x,-.04,0,bronze);
  box(geometric,.16,.13,.045,0,.02,.236,bronze);
  const hinge=new THREE.Group();hinge.position.set(0,.16,-.205);geometric.add(hinge);
  let lidOpen=0, glbChest=null;
  function setLid(value) {
    lidOpen=value;
    hinge.rotation.x=-1.65*value;
    if(glbChest) { glbChest.action.time=value*glbChest.clip.duration; glbChest.mixer.update(0); }
  }
  loadChestModel().then(({model,lid,clip})=>{
    if (!vivo) return;                          // carga concluída depois da saída: não recoloca
    const box3=new THREE.Box3().setFromObject(model), size=new THREE.Vector3();box3.getSize(size);
    const scale=.8/Math.max(size.x,1e-6);
    model.scale.setScalar(scale);
    model.position.set(-(box3.min.x+box3.max.x)/2*scale,-.2125-box3.min.y*scale,-(box3.min.z+box3.max.z)/2*scale);
    const mixer=new THREE.AnimationMixer(model), action=mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;
    glbChest={model,lid,clip,mixer,action};
    chest.add(model);geometric.visible=false;setLid(lidOpen);needsRender=true;
    markChest('glb');
  }).catch(error=>{
    if (!vivo) return;
    markChest('geometrico');
    console.warn('Baú GLB indisponível; usando o baú geométrico.', error?.message||error);
  });
  box(hinge,.8,.14,.44,0,.045,.20,lidMat);
  box(hinge,.8,.045,.45,0,.13,.20,bronze);

  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=724;
  const context=canvas.getContext('2d');
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const card3d=new THREE.Mesh(new THREE.PlaneGeometry(.42,.59),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,transparent:true,depthTest:false}));
  card3d.position.set(0,.05,.22);card3d.scale.setScalar(.13);card3d.visible=false;root.add(card3d);
  // Renderiza só quando algo muda (pose nova do QR, animação ou troca de visibilidade).
  let needsRender=true, lastPose=-1, tilt=null;

  function showReady() {
    if (!vivo || !ativo) return;
    const full=Boolean(progress?.complete) && !openingKey;
    // Uma abertura pendente (resposta perdida) sempre pode ser recuperada com a mesma chave.
    const semCota=semCotaHoje();
    // Passou da meia-noite informada pelo servidor: pergunta de novo (quem decide é o servidor).
    if (semCota && dia.next_draw_at && Date.now() >= Date.parse(dia.next_draw_at) && performance.now() - ultimaConsultaAuto > 60000) {
      ultimaConsultaAuto = performance.now(); consultarDia();
    }
    openButton.hidden=full || semCota || !detected || freshScanRequired;
    if (full) status('Você encontrou todas as 60 cartas da coleção!');
    else if (semCota) status(detected ? `QR da sua conta reconhecido. ${proximaAbertura()}` : proximaAbertura());
    else if(freshScanRequired) status(hasSeenTargetAway?'Aponte novamente para o QR da sua conta para iniciar outra abertura.':'Afaste a câmera do QR e volte a apontar para ele.');
    else if(detected) status('QR da sua conta reconhecido. Toque em ABRIR BAÚ para descobrir uma carta!');
    // Não apaga o "QR de teste lido ✓" enquanto o QR de teste continua sendo lido (evita piscar
    // quando uma resposta da API chega no meio, ex.: a consulta da cota do dia).
    else if(teste.leituras.length && performance.now() - teste.leituras[teste.leituras.length-1] < 1500) return;
    else status('Aponte para o QR do baú da sua conta (impresso ou em outra tela).');
  }
  anchor.onTargetFound=()=>{
    detected=true;
    if(freshScanRequired && hasSeenTargetAway) { freshScanRequired=false; phase='ready'; }
    if(phase==='idle'||phase==='ready') showReady();
  };
  anchor.onTargetLost=()=>{
    detected=false;
    openButton.hidden=true;
    if(freshScanRequired) hasSeenTargetAway=true;
    if(phase==='idle'||phase==='ready') showReady();
  };

  function showReward() {
    phase='reward';card3d.visible=false;needsRender=true;
    setFace(faceA,current,0);
    setFace(faceB,current,1);
    flipStage=0;flipTurns=0;
    rotor.style.transition='none';rotor.style.transform='rotateY(0deg)';
    void rotor.offsetWidth;rotor.style.transition='transform .78s cubic-bezier(.2,.8,.2,1)';
    $('#flipLabel').textContent=flipLabels[0];
    // Raridade como texto discreto fora da arte (a carta e a moldura oficiais não mudam).
    $('#rarityLabel').textContent=NOMES_RARIDADE[current.raridade]||'';
    const allCollected=Boolean(progress?.complete);
    rescanButton.textContent=allCollected?'COLEÇÃO COMPLETA':'ESCANEAR NOVAMENTE';
    rescanButton.disabled=allCollected;
    let x=0,y=110;
    if(detected) {
      scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      const v=new THREE.Vector3();card3d.getWorldPosition(v);v.project(camera);
      if(Number.isFinite(v.x)&&Number.isFinite(v.y)) {
        x=Math.max(-innerWidth,Math.min(innerWidth,v.x*innerWidth*.5));
        y=Math.max(-innerHeight,Math.min(innerHeight,-v.y*innerHeight*.5));
      }
    }
    stage.style.setProperty('--from-x',`${x}px`);
    stage.style.setProperty('--from-y',`${y}px`);
    reward.hidden=false;reward.classList.remove('entrance');void reward.offsetWidth;reward.classList.add('entrance');
    $('#flipButton').focus();
    import('/card-tilt.js').then(({anexarInclinacao})=>{
      if(!vivo||phase!=='reward'||tilt) return;
      tilt=anexarInclinacao($('#cardTilt'),$('#tiltControl'));
    }).catch(()=>{});
    status(`${current.nome} entrou na sua coleção. Gire a carta para revelar as três faces.`);
  }

  on(openButton,'click',async()=>{
    if(!ativo || !detected || freshScanRequired || (phase!=='idle' && phase!=='ready')) return;
    if(progress?.complete && !openingKey){showReady();return;}
    if(semCotaHoje()){showReady();return;}
    phase='requesting';openButton.hidden=true;
    status('Consultando o baú…');
    openingKey ||= crypto.randomUUID();
    try { sessionStorage.setItem(pendingStorage, openingKey); } catch { /* chave em memória */ }
    let result;
    try {
      result = await api('/draws', {method:'POST', headers:{'Idempotency-Key':openingKey, 'X-Bau-Qr':codigoDaConta}});
    } catch(error) {
      if (!vivo) return;
      phase='ready';
      if(error.status===401) { ui.sessaoPerdida(); return; }   // sessão expirou: ra.js desliga a leitura
      if(error.status===409 && error.data?.code==='daily_draw_limit') {
        // Recusa da cota (nada foi gravado): a chave não foi usada e pode ser descartada.
        openingKey=null; try { sessionStorage.removeItem(pendingStorage); } catch {}
        dia={ ...(dia||{}), available:false, complete:false, next_draw_at:error.data.next_draw_at };
        showReady(); return;
      }
      showReady();
      status(`${error.message} Toque em ABRIR BAÚ para tentar recuperar esta abertura.`);
      return;
    }
    if (!vivo) return;                            // conta trocada/saída durante a espera
    progress=result.progress;updateProgress();
    dia={ ...(dia||{}), available:false, complete:Boolean(result.complete), next_draw_at:result.next_draw_at };
    api('/album/progress').then(latest => { if (!vivo) return; progress=latest;updateProgress(); }).catch(() => {});
    if(!result.legend) { openingKey=null; try { sessionStorage.removeItem(pendingStorage); } catch {} phase='ready';showReady();return; }
    current=result.legend;
    drawCanvasCard(context,current);texture.needsUpdate=true;
    const art = legendImages.find(image => image.id === current.id && image.src);
    if (art) {
      const card = current, image = new Image();
      image.onload = () => {
        if (!vivo || current !== card) return;
        context.fillStyle='#151117';context.fillRect(64,136,384,258);
        const scale=Math.min(384/image.naturalWidth,258/image.naturalHeight);
        const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
        context.drawImage(image,256-w/2,265-h/2,w,h);texture.needsUpdate=true;
      };
      image.src=art.src;
    }
    phase='opening';openingAt=performance.now();
    card3d.visible=false;
    openButton.hidden=true;
    status('O baú foi aberto... algo está saindo de dentro dele!');
  });

  on($('#flipButton'),'click',()=>{
    if(phase!=='reward') return;
    const next=(flipStage+1)%3;
    setFace(flipTurns%2===0?faceB:faceA,current,next);
    flipStage=next;flipTurns+=1;
    rotor.style.transform=`rotateY(${flipTurns*180}deg)`;
    $('#flipLabel').textContent=flipLabels[next];
  });

  on(rescanButton,'click',()=>{
    if(phase!=='reward'||progress?.complete) return;
    openingKey=null;
    try { sessionStorage.removeItem(pendingStorage); } catch { /* chave em memória */ }
    tilt?.destruir();tilt=null;
    reward.hidden=true;reward.classList.remove('entrance');
    card3d.visible=false;setLid(0);innerGlow.intensity=0;needsRender=true;
    phase='ready';
    freshScanRequired=true;
    hasSeenTargetAway=!detected;
    consultarDia();
    showReady();
  });

  function quadro() {
    let animating=false;
    if(phase==='opening') {
      animating=true;
      // Movimento reduzido: mesma sequência, mais curta e sem a carta voando.
      const elapsed=(performance.now()-openingAt)*(reducedMotion()?3:1);
      const lid=easeOutCubic(elapsed/850);
      setLid(lid);
      innerGlow.intensity=8*lid;
      const t=easeOutCubic((elapsed-340)/1300);
      card3d.visible=elapsed>=360;
      card3d.position.set(0,.05+.68*t,.22+.8*t);
      card3d.scale.setScalar(.13+1.08*t);
      card3d.rotation.z=Math.sin(t*Math.PI)*-.06;
      if(elapsed>=1750) showReward();
    } else if((phase==='ready'||phase==='idle') && (lidOpen>.001||innerGlow.intensity>.01)) {
      animating=true;
      setLid(THREE.MathUtils.lerp(lidOpen,0,.12));
      innerGlow.intensity=THREE.MathUtils.lerp(innerGlow.intensity,0,.12);
    }
    const pose=tracker.poseVersion;
    if(!animating && !needsRender && pose===lastPose) return;
    lastPose=pose;needsRender=false;
    renderer.render(scene,camera);
  }

  return {
    userId: user.id,
    tracker,
    // Câmera ativa + sessão válida: começa a ler o QR e a desenhar o baú sob demanda.
    ativar() {
      if (!vivo || ativo) return;
      ativo = true; teste.inicio = performance.now(); teste.primeira = 0; tracker.startScanning(); renderer.setAnimationLoop(quadro); needsRender = true;
      showReady();
    },
    // Câmera parada ou sessão em revalidação: nenhuma leitura nem desenho.
    suspender() {
      if (!ativo) return;
      ativo = false; tracker.stopScanning(); renderer.setAnimationLoop(null);
      detected = false; openButton.hidden = true;
      if (phase === 'opening' || phase === 'requesting') phase = 'ready';
    },
    // Saída, logout ou troca de conta: libera listeners, cena e o que estiver na tela.
    destruir() {
      if (!vivo) return;
      this.suspender(); vivo = false; sinal.abort();
      tilt?.destruir(); tilt = null;
      reward.hidden = true; reward.classList.remove('entrance'); faceA.replaceChildren(); faceB.replaceChildren();
      tracker.dispose(); texture.dispose();
      glbChest?.mixer.stopAllAction();
    },
  };
}
