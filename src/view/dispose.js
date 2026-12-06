// 峠を切り替えるときに、前の峠の形・材質・テクスチャ・木を GPU から解放する。
// userData.shared の材質（使い回すもの）は残す。
export function disposeGroup(g) {
  g.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (m.userData?.shared) continue;
      m.map?.dispose();
      m.dispose();
    }
  });
  g.removeFromParent();
}
