// ============================================================
// Planar reflection: dunia digambar sekali lagi dari kamera yang
// dicerminkan terhadap bidang jalan, lalu dipakai oleh bahan jalan.
// ============================================================
import * as THREE from 'three';

import { poles } from './poles.js';

export const LAPIS_TANPA_CERMIN = 2;   // objek di lapisan ini tidak ikut di cermin

export function buatCermin() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const kam = new THREE.PerspectiveCamera(), n = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3(), l = new THREE.Vector3(), q = new THREE.Vector4(), klip = new THREE.Vector4();
  const rot = new THREE.Matrix4(), bidang = new THREE.Plane();
  const seragam = {
    tCermin: { value: rt.texture }, mCermin: { value: new THREE.Matrix4() },
    cerminTitik: { value: new THREE.Vector3() }, cerminNormal: { value: new THREE.Vector3(0, 1, 0) }, cerminNyala: { value: 0 },
  };
  return {
    seragam,
    ukuran(w, h) { rt.setSize(Math.max(4, Math.round(w * 0.5)), Math.max(4, Math.round(h * 0.5))); },
    gambar(renderer, scene, kamera, titik, normal, sembunyi) {
      p.copy(titik).addScaledVector(normal, -0.03); n.copy(normal);
      c.setFromMatrixPosition(kamera.matrixWorld);
      v.subVectors(p, c);
      if (v.dot(n) > 0) return;
      rot.extractRotation(kamera.matrixWorld);
      v.reflect(n).negate().add(p);
      l.set(0, 0, -1).applyMatrix4(rot).add(c);
      const sasaran = p.clone().sub(l).reflect(n).negate().add(p);
      kam.position.copy(v);
      kam.up.set(0, 1, 0).applyMatrix4(rot).reflect(n);
      kam.lookAt(sasaran);
      kam.updateMatrixWorld();
      kam.projectionMatrix.copy(kamera.projectionMatrix);
      seragam.mCermin.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(kam.projectionMatrix).multiply(kam.matrixWorldInverse);
      seragam.cerminTitik.value.copy(p); seragam.cerminNormal.value.copy(n);
      // potong semua yang berada di bawah bidang jalan
      bidang.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(kam.matrixWorldInverse);
      klip.set(bidang.normal.x, bidang.normal.y, bidang.normal.z, bidang.constant);
      const e = kam.projectionMatrix.elements;
      q.set((Math.sign(klip.x) + e[8]) / e[0], (Math.sign(klip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      klip.multiplyScalar(2 / klip.dot(q));
      e[2] = klip.x; e[6] = klip.y; e[10] = klip.z + 1; e[14] = klip.w;
      kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();

      const lama = renderer.getRenderTarget(), bayang = renderer.shadowMap.autoUpdate, tampak = sembunyi.map((o) => o.visible);
      renderer.shadowMap.autoUpdate = false;
      sembunyi.forEach((o) => { o.visible = false; });
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, kam); renderer.setRenderTarget(lama);
      sembunyi.forEach((o, i) => { o.visible = tampak[i]; });
      renderer.shadowMap.autoUpdate = bayang;
    },
  };
}

// Bahan jalan: aspal PBR + genangan + pantulan cermin + riak hujan
export function bahanJalan(t, butir, cermin, tema) {
  const b = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, metalness: 0, envMapIntensity: 0.6 });
  const sj = { uBasah: { value: tema.jalan.basah }, uGenang: { value: tema.jalan.genang }, uKering: { value: tema.jalan.kering }, uHujan: { value: tema.cuaca.hujan }, uWaktuJalan: { value: 0 }, tButir: { value: butir.normalMap } };
  b.userData.seragam = sj;
  b.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, cermin.seragam, sj);
    s.vertexShader = 'varying vec3 vDunia;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vDunia = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = /* glsl */ `
      varying vec3 vDunia;
      uniform sampler2D tCermin, tButir; uniform mat4 mCermin; uniform vec3 cerminTitik, cerminNormal;
      uniform float cerminNyala, uBasah, uGenang, uKering, uHujan, uWaktuJalan;
      float hJ(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
      vec2 riak(vec2 p) {                                   // lingkaran tetes hujan
        vec2 g = floor(p), f = fract(p) - 0.5, h = vec2(0.0);
        float a = hJ(g), t = fract(uWaktuJalan * (0.9 + a * 0.7) + a * 7.0);
        vec2 o = (vec2(hJ(g + 3.1 + floor(uWaktuJalan * (0.9 + a * 0.7) + a * 7.0)), hJ(g + 8.7)) - 0.5) * 0.5;
        float d = length(f - o), r = t * 0.42;
        return (f - o) / max(d, 0.01) * sin((d - r) * 60.0) * smoothstep(0.06, 0.0, abs(d - r)) * (1.0 - t);
      }
    ` + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
        float cekung = texture2D(roughnessMap, vRoughnessMapUv).r;
        float air = smoothstep(1.0 - uGenang, 1.0 - uGenang + 0.16, cekung) * step(0.01, uGenang);
        diffuseColor.rgb *= 1.0 - uBasah * 0.42 - air * 0.2;
        roughnessFactor = mix(mix(roughnessFactor, roughnessFactor * 0.42, uBasah), 0.03, air);`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        vec3 nb = texture2D(tButir, vNormalMapUv * vec2(11.0, 22.0)).xyz * 2.0 - 1.0;
        float dekatJ = smoothstep(26.0, 4.0, length(vViewPosition));
        normal = normalize(normal + tbn * vec3(nb.xy, 0.0) * 0.3 * dekatJ);
        vec3 nDatar = normalize(vNormal);
        normal = normalize(mix(normal, nDatar, air * 0.94));
        vec2 rp = uHujan > 0.0 ? (riak(vDunia.xz * 2.2) + riak(vDunia.xz * 3.1 + 5.0) * 0.7) * min(1.0, uHujan * 1.4) * smoothstep(40.0, 6.0, length(vViewPosition)) : vec2(0.0);`)
      .replace('#include <opaque_fragment>', /* glsl */ `
        if (cerminNyala > 0.5) {
          vec3 pB = vDunia - cerminNormal * dot(vDunia - cerminTitik, cerminNormal);
          vec4 pc = mCermin * vec4(pB, 1.0);
          float nv = clamp(dot(nDatar, normalize(vViewPosition)), 0.0, 1.0), fr = pow(1.0 - nv, 5.0);
          vec2 geser = (normal - nDatar).xy * 0.032 * (1.0 - air * 0.75) + rp * 0.012 * (0.35 + air);
          vec2 uvc = pc.xy / pc.w + geser;
          float bur = mix(3.4 - uBasah * 1.2, 0.0, air), lebar = mix(0.05, 0.002, air);
          vec3 pn = vec3(0.0); float bt = 0.0;
          for (int i = -3; i <= 3; i++) {                    // pantulan memanjang tegak seperti di aspal basah
            float w = 1.0 - abs(float(i)) * 0.22;
            pn += min(textureLod(tCermin, clamp(uvc + vec2(0.0, float(i) * lebar), 0.002, 0.998), bur).rgb, vec3(6.0)) * w; bt += w;
          }
          pn /= bt;
          float kuatC = mix(uBasah * (0.16 + 0.75 * fr), 0.30 + 0.68 * fr, air) + uKering * fr * fr * 1.5;
          outgoingLight = mix(outgoingLight, pn, clamp(kuatC, 0.0, 0.95));
        }
        outgoingLight += vec3(0.7, 0.8, 1.0) * max(0.0, rp.x + rp.y) * 0.05 * (0.3 + air);
        #include <opaque_fragment>`);
  };
  b.customProgramCacheKey = () => 'jalan-cermin';
  return poles(b, 'jalan');
}
