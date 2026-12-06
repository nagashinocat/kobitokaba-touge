export function arc(radius, angle, n = 60, left = true) {
  // starts at origin heading -z, turns left (toward -x) or right
  const sgn = left ? 1 : -1;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / (n - 1)) * angle;
    return { x: sgn * (-radius + radius * Math.cos(a)), y: 0, z: -radius * Math.sin(a) };
  });
}
