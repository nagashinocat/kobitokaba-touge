// 実際の道のデータ（GPX の trkpt か GeoJSON の LineString）を、コースの JSON に変換する。
// 使い方: node tools/trace-course.mjs input.gpx|input.geojson out.json 名前 サブ名 [間引きm=15]
import { readFileSync, writeFileSync } from 'node:fs';
const [, , inp, out, name = '峠', sub = '', thin = '15'] = process.argv;
const txt = readFileSync(inp, 'utf8');
let pts = [];
if (inp.endsWith('.gpx')) {
  for (const m of txt.matchAll(/<trkpt[^>]*lat="([\d.-]+)"[^>]*lon="([\d.-]+)"[^>]*>([\s\S]*?)<\/trkpt>/g)) {
    const ele = /<ele>([\d.-]+)<\/ele>/.exec(m[3]);
    pts.push({ lat: +m[1], lon: +m[2], ele: ele ? +ele[1] : 0 });
  }
} else {
  const g = JSON.parse(txt);
  const geom = g.type === 'FeatureCollection' ? g.features[0].geometry : g.type === 'Feature' ? g.geometry : g;
  pts = geom.coordinates.map(([lon, lat, ele = 0]) => ({ lat, lon, ele }));
}
// 等間隔に間引く
const R = 6378137, k = Math.PI / 180;
const d = (a, b) => Math.hypot((b.lon - a.lon) * k * R * Math.cos(a.lat * k), (b.lat - a.lat) * k * R);
const kept = [pts[0]];
for (const p of pts.slice(1)) if (d(kept[kept.length - 1], p) >= +thin) kept.push(p);
// 下り向きにそろえる
if (kept[0].ele < kept[kept.length - 1].ele) kept.reverse();
writeFileSync(out, JSON.stringify({ name, sub, source: inp, points: kept, landmarks: [] }, null, 1));
console.log('points', kept.length);
