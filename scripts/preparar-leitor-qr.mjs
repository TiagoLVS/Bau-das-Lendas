import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'

// Arquivos servidos à RA estática (public/ra.html), copiados das versões instaladas pelo npm.
mkdirSync('public/vendor/addons/loaders', { recursive: true })
mkdirSync('public/vendor/addons/utils', { recursive: true })
copyFileSync('node_modules/jsqr/dist/jsQR.js', 'public/vendor/jsQR.js')
copyFileSync('node_modules/jsqr/LICENSE', 'public/vendor/jsQR.LICENSE')
// Build minificado do mesmo Three.js 0.160 (≈670 kB em vez de ≈1,27 MB; ≈166 kB vs ≈256 kB com gzip).
copyFileSync('node_modules/three/build/three.module.min.js', 'public/vendor/three.module.min.js')
copyFileSync('node_modules/three/LICENSE', 'public/vendor/three.LICENSE')
// GLTFLoader da mesma versão, carregado sob demanda só para o baú GLB.
copyFileSync('node_modules/three/examples/jsm/loaders/GLTFLoader.js', 'public/vendor/addons/loaders/GLTFLoader.js')
copyFileSync('node_modules/three/examples/jsm/utils/BufferGeometryUtils.js', 'public/vendor/addons/utils/BufferGeometryUtils.js')
// O build completo não é mais servido.
if (existsSync('public/vendor/three.module.js')) rmSync('public/vendor/three.module.js')
console.log('RA preparada: jsQR 1.4.0, Three.js minificado e GLTFLoader locais.')
