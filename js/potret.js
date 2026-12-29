// ============================================================
// Foto karakter dengan latar tembus pandang, dipakai di layar chat.
// Difoto langsung dari model 3D, jadi bajunya selalu sama dengan yang sedang dipakai.
// ============================================================
import * as THREE from 'three';
import { angin } from './gaya.js';

const L = 600, T = 800;
export function buatPotret(renderer) {
  const sasaran = new THREE.WebGLRenderTarget(L, T, { samples: 4, colorSpace: THREE.SRGBColorSpace });
  const studio = new THREE.Scene();
  studio.add(new THREE.HemisphereLight(0xffffff, 0xd8c8c0, 1.7));
  const lampu = new THREE.DirectionalLight(0xffffff, 1.9); lampu.position.set(1.5, 3, 3); studio.add(lampu);
  const kamera = new THREE.PerspectiveCamera(24, L / T, 0.1, 30);
  kamera.position.set(1.1, 1.25, 4.9); kamera.lookAt(0, 0.93, 0);

  return (p, k) => {
    if (!p.model) return null;
    const a = p.akar, induk = a.parent, pos = a.position.clone(), putar = a.quaternion.clone(), tampak = a.visible;
    const u = angin.uAngin.value.clone(), kuat = angin.uKuat.value, lama = renderer.getRenderTarget(), alfa = renderer.getClearAlpha();
    const px = new Uint8Array(L * T * 4);
    try {
      p.pulih(); studio.add(a); a.visible = p.rig.visible = true; a.position.set(0, 0, 0); a.quaternion.identity(); p.rig.rotation.set(0, 0, 0);
      p.animasi(k, 1.2, 0.02);
      angin.uAngin.value.set(-1, 0, 0.15).normalize(); angin.uKuat.value = 0.45;
      renderer.setRenderTarget(sasaran); renderer.setClearAlpha(0); renderer.clear();
      renderer.render(studio, kamera);
      renderer.readRenderTargetPixels(sasaran, 0, 0, L, T, px);
    } finally {
      renderer.setRenderTarget(lama); renderer.setClearAlpha(alfa);
      angin.uAngin.value.copy(u); angin.uKuat.value = kuat;
      induk.add(a); a.position.copy(pos); a.quaternion.copy(putar); a.visible = tampak;
      p.pulih();
    }
    const c = document.createElement('canvas'); c.width = L; c.height = T;
    const x = c.getContext('2d'), g = x.createImageData(L, T), d = g.data;
    for (let y = 0; y < T; y++) d.set(px.subarray((T - 1 - y) * L * 4, (T - y) * L * 4), y * L * 4);
    for (let i = 0; i < d.length; i += 4) {               // tepi halus: kembalikan warna yang sudah tercampur bening
      const v = d[i + 3]; if (!v || v === 255) continue;
      const m = (255 / v) ** (1 / 2.2); d[i] *= m; d[i + 1] *= m; d[i + 2] *= m;
    }
    x.putImageData(g, 0, 0);
    return c;
  };
}
