import * as THREE from 'three';

export const NIGHT_SKY = 0x0b1020;

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const film = new URLSearchParams(location.search).has('film');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, film ? 2 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT_SKY);
  scene.fog = new THREE.Fog(NIGHT_SKY, 20, 140);

  // 月明かり（青く暗い）と、ほんのりした環境光
  scene.add(new THREE.HemisphereLight(0x6a7bb0, 0x1a2214, 0.9));
  const moon = new THREE.DirectionalLight(0x9fb4e8, 0.6);
  moon.position.set(-40, 80, 30);
  scene.add(moon);

  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  // カメラ側からの弱い光（夜でも動物の形が見えるように）
  const fill = new THREE.DirectionalLight(0xc8d4ff, 0.9);
  fill.position.set(0, 1, 1);
  camera.add(fill);
  scene.add(camera);

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 縦画面では横の視野が狭くなりすぎないように縦の画角を広げる
    camera.fov = w < h ? 70 : 58;
    camera.updateProjectionMatrix();
  }
  resize();
  return { renderer, scene, camera, resize };
}
