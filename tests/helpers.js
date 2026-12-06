export function arc(radius, angle, n = 60, left = true) {
  // starts at origin heading -z, turns left (toward -x) or right
  const sgn = left ? 1 : -1;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / (n - 1)) * angle;
    return { x: sgn * (-radius + radius * Math.cos(a)), y: 0, z: -radius * Math.sin(a) };
  });
}

export function countHairpins(c, kMin) {
  let n = 0, inside = false;
  for (let s = 0; s < c.length; s += 1) {
    const hot = Math.abs(c.curvatureAt(s)) > kMin;
    if (hot && !inside) n++;
    inside = hot;
  }
  return n;
}

export function minSelfDistance(c, gap) {
  let min = Infinity;
  for (let a = 0; a < c.length; a += 4) {
    const pa = c.pointAt(a);
    for (let b = a + gap; b < c.length; b += 4) {
      const pb = c.pointAt(b);
      min = Math.min(min, Math.hypot(pa.x - pb.x, pa.z - pb.z));
    }
  }
  return min;
}
