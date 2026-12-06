// ドリフト中のテールランプの残光: しっぽの光の通り道を、赤い光の帯として少しのあいだ残す
import * as THREE from 'three';

export const TRAIL_LIFE = 0.7; // 秒
const MAX = 64;

/** 純粋関数: 点の列を1コマ進める。active のときだけ新しい点を足す */
export function stepTrail(pts, pos, active, dt) {
  const out = [];
  for (const p of pts) { const age = p.age + dt; if (age < TRAIL_LIFE) out.push({ ...p, age }); }
  if (active) out.push({ x: pos.x, y: pos.y, z: pos.z, age: 0 });
  return out.length > MAX ? out.slice(out.length - MAX) : out;
}

const vert = /* glsl */ `
  attribute float alpha; varying float vA;
  void main() { vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const frag = /* glsl */ `
  uniform vec3 color; varying float vA;
  void main() { gl_FragColor = vec4(color * vA, vA); }`;

export function createTrail(color = 0xff2020, width = 0.35) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX * 2 * 3), alpha = new Float32Array(MAX * 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const idx = [];
  for (let i = 0; i < MAX - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) } }, vertexShader: vert, fragmentShader: frag,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 11;
  let pts = [];
  const side = new THREE.Vector3(), dir = new THREE.Vector3(), toCam = new THREE.Vector3();
  return {
    mesh,
    clear() { pts = []; geo.setDrawRange(0, 0); },
    update(worldPos, active, camera, dt) {
      pts = stepTrail(pts, worldPos, active, dt);
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)];
        dir.set(q.x - o.x, q.y - o.y, q.z - o.z);
        toCam.set(camera.position.x - p.x, camera.position.y - p.y, camera.position.z - p.z);
        side.crossVectors(dir, toCam).normalize();
        const life = 1 - p.age / TRAIL_LIFE;
        const w = width * (0.4 + 0.6 * life);
        pos.set([p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w], i * 6);
        alpha[i * 2] = alpha[i * 2 + 1] = life * life * 0.9;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.alpha.needsUpdate = true;
      geo.setDrawRange(0, Math.max(0, (n - 1) * 6));
    },
  };
}
