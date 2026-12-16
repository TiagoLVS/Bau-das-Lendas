import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { estimateQrPose, lerQrDoBau } from '../public/qr-pose.js'

for (const [name, rotation, translation] of [
  ['frontal', [0,0,0], [0,0,-3]],
  ['inclinado e deslocado', [.3,-.4,.15], [.2,-.1,-4]],
  ['girado', [-.3,.2,.8], [-.4,.3,-5]],
]) {
  test(`pose do QR ${name} reprojeta os quatro cantos`, () => {
    const width=960, height=720;
    const camera=new THREE.PerspectiveCamera(60,width/height,.01,150);
    camera.updateMatrixWorld();
    const expected=new THREE.Matrix4().compose(new THREE.Vector3(...translation),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(1,1,1));
    const corners=[[-.5,.5],[.5,.5],[.5,-.5],[-.5,-.5]].map(([x,y]) => {
      const point=new THREE.Vector3(x,y,0).applyMatrix4(expected).project(camera);
      return {x:(point.x+1)*width/2,y:(1-point.y)*height/2};
    });
    const actual=estimateQrPose(corners,width,height);
    assert.ok(actual);
    expected.elements.forEach((value,index) => assert.ok(Math.abs(value-actual[index])<1e-6, `elemento ${index}`));
  });
}

test('pose rejeita quadriláteros degenerados e coordenadas inválidas', () => {
  assert.equal(estimateQrPose(Array(4).fill({x:100,y:100}),640,480),null);
  assert.equal(estimateQrPose([{x:NaN,y:1},{x:2,y:1},{x:2,y:2},{x:1,y:2}],640,480),null);
  assert.equal(estimateQrPose([],640,480),null);
});

test('QR do baú: código da conta ou QR de teste, só da mesma origem; os antigos QR fixos não valem', () => {
  const origin='https://bau.example', codigo='AbCdEfGhIjKlMnOpQrStUv';
  assert.deepEqual(lerQrDoBau(`${origin}/ra.html#bau=${codigo}`,origin),{tipo:'conta',codigo});
  assert.deepEqual(lerQrDoBau(`${origin}/ra.html#teste-leitura`,origin),{tipo:'teste'});
  for (const value of [`${origin}/`,`${origin}/ra.html`,`${origin}/ra.html?lenda=kiyohime`,`${origin}/ra.html?x=1#bau=${codigo}`,
    `${origin}/ra.html#bau=curto`,`${origin}/ra.html#bau=${codigo}<script>`,`https://evil.example/ra.html#bau=${codigo}`,
    `https://evil.example/ra.html#teste-leitura`,'javascript:alert(1)','ilegivel'])
    assert.equal(lerQrDoBau(value,origin),null,value);
});

test('QR de apresentação: texto fixo comparado por igualdade exata, independente do endereço', async () => {
  const { QR_APRESENTACAO } = await import('../public/qr-apresentacao.js')
  assert.equal(QR_APRESENTACAO, 'BAU_DAS_LENDAS:APRESENTACAO:V1')
  for (const origem of ['http://localhost:5176', 'https://exemplo-de-teste.example']) {
    assert.deepEqual(lerQrDoBau(QR_APRESENTACAO, origem), { tipo: 'apresentacao' })
  }
  for (const valor of ['bau_das_lendas:apresentacao:v1', ` ${QR_APRESENTACAO}`, `${QR_APRESENTACAO}\n`, 'BAU_DAS_LENDAS:APRESENTACAO:V2',
    'http://localhost:5176/ra.html#BAU_DAS_LENDAS:APRESENTACAO:V1', 'BAU_DAS_LENDAS:APRESENTACAO']) {
    assert.equal(lerQrDoBau(valor, 'http://localhost:5176'), null, valor)
  }
})
