// 会話の「顔の窓」に出す絵: 動物の3Dモデルを、顔のアップで1枚だけ描いて画像にする
import * as THREE from 'three';

const cache = new Map();

export function renderPortrait(renderer, view, { size = 256, bg = 0x101830 } = {}) {
  if (cache.has(view.name)) return cache.get(view.name);
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(bg);
  sc.add(new THREE.HemisphereLight(0xdde6ff, 0x302838, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(2, 3, 4);
  sc.add(key);
  // いったん絵のための場面へ移して、正面やや斜めを向かせる
  const parent = view.root.parent;
  const pos = view.root.position.clone(), rot = view.root.rotation.clone();
  sc.add(view.root);
  view.root.position.set(0, 0, 0);
  view.root.rotation.set(0, 0, 0);
  // 目の光・ライト・テールランプは顔を隠すので消す
  const hidden = [view.eyes, view.tailLight].filter((o) => o && o.visible);
  hidden.forEach((o) => (o.visible = false));
  view.root.updateMatrixWorld(true);
  const e = view.eyes ? view.eyes.position.clone() : new THREE.Vector3(0, view.height * 0.8, view.height * 0.6);
  const d = Math.min(2.3, Math.max(1.5, view.height * 0.85));
  const a = 0.55;
  const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
  cam.position.set(e.x + Math.sin(a) * d, e.y + d * 0.15, e.z + Math.cos(a) * d);
  cam.lookAt(e.x, e.y - d * 0.12, e.z);
  const rt = new THREE.WebGLRenderTarget(size, size, { colorSpace: THREE.SRGBColorSpace });
  const prevRT = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(sc, cam);
  const px = new Uint8Array(size * size * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
  renderer.setRenderTarget(prevRT);
  rt.dispose();
  // 元の場所へ戻す
  hidden.forEach((o) => (o.visible = true));
  if (parent) parent.add(view.root); else sc.remove(view.root);
  view.root.position.copy(pos);
  view.root.rotation.copy(rot);
  // 上下が逆なので反転して画像に
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
  g.putImageData(img, 0, 0);
  const url = c.toDataURL('image/png');
  cache.set(view.name, url);
  return url;
}
