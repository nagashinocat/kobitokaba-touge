import { createScene } from './view/scene.js';
import { buildRoadMesh } from './view/road.js';
import { buildCourse } from './course/course.js';
import { latLonToLocal } from './course/geo.js';
import hakone from './course/data/hakone.json';

const canvas = document.getElementById('game');
const { renderer, scene, camera, resize } = createScene(canvas);
const course = buildCourse(latLonToLocal(hakone.points));
if (new URLSearchParams(location.search).get('view') === 'animals') {
  import('./viewer.js').then((m) => m.animalViewer({ renderer, scene, camera }));
  throw new Error('viewer');
}
scene.add(buildRoadMesh(course));
addEventListener('resize', resize);

let s = Number(new URLSearchParams(location.search).get('s') || 0);
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  s = (s + dt * 18) % course.length;
  const p = course.toWorld(s, 0), a = course.toWorld(Math.min(s + 12, course.length), 0);
  camera.position.set(p.x, p.y + 3, p.z);
  camera.lookAt(a.x, a.y + 1, a.z);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
