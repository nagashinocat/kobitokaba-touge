import * as THREE from 'three';

// 目の光: 2つの光る点＋前へ伸びる光の帯（加算合成）。プレイヤーだけ本物の照明を1つ持つ。
const beamVert = /* glsl */ `
  varying float vAlong; varying float vEdge;
  void main() {
    vAlong = uv.y; vEdge = abs(uv.x - 0.5) * 2.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const beamFrag = /* glsl */ `
  uniform vec3 color; uniform float strength;
  varying float vAlong; varying float vEdge;
  void main() {
    float a = pow(1.0 - vAlong, 1.6) * (1.0 - vEdge * 0.6) * strength;
    gl_FragColor = vec4(color * a, a);
  }`;

function beamMaterial(color, strength) {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength } },
    vertexShader: beamVert, fragmentShader: beamFrag,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
let glowTex = null;

/**
 * view.root（ゲーム単位の座標）に目を付ける。目の位置は毎フレーム updateEyes で頭の骨に合わせる。
 * withLight: プレイヤーだけ true（スマホの重さのため照明は1つまで）
 */
export function attachEyes(view, color, { withLight = false, length = 16 } = {}) {
  glowTex ??= glowTexture();
  const h = view.height;
  const eyes = new THREE.Group();
  const spread = view.eyeSpread ?? Math.max(0.09, h * 0.13);
  const beamGeo = new THREE.ConeGeometry(length * 0.22, length, 20, 1, true);
  beamGeo.translate(0, -length / 2, 0); // 先端を原点に
  beamGeo.rotateX(-Math.PI / 2); // +z へ伸ばす
  // uv.y を「目からの距離」に揃える
  const pos = beamGeo.attributes.position, uv = beamGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, pos.getZ(i) / length);
  const mat = beamMaterial(color, withLight ? 0.22 : 0.32);
  for (const x of [spread, -spread]) {
    const beam = new THREE.Mesh(beamGeo, mat);
    beam.position.x = x;
    beam.renderOrder = 10;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.scale.setScalar(Math.max(0.18, h * 0.22));
    glow.position.x = x;
    eyes.add(beam, glow);
  }
  let light = null;
  if (withLight) {
    light = new THREE.SpotLight(color, 90, 45, 0.55, 0.65, 1.6);
    light.position.set(0, 0, 0);
    light.target.position.set(0, -1.5, 12);
    eyes.add(light, light.target);
  }
  view.root.add(eyes);
  view.eyes = eyes;
  updateEyes(view);
  return { group: eyes, light };
}

const tmp = new THREE.Vector3();
export function updateEyes(view) {
  if (!view.eyes) return;
  const h = view.height;
  if (view.head && !view.fallback) {
    view.head.getWorldPosition(tmp);
    view.root.worldToLocal(tmp);
  } else {
    tmp.set(0, h * 0.8, h * 0.9);
  }
  if (view.eyeOffset) view.eyes.position.copy(tmp).add(view.eyeOffset);
  else view.eyes.position.set(tmp.x, tmp.y + h * 0.12, tmp.z + h * 0.08);
}
