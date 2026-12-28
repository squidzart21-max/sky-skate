// ============================================================
// Poles permukaan. Dipasang ke semua bahan PBR:
//  - noise prosedural di ruang dunia (noda, lumut, karat, batu di lereng)
//  - bump: tonjolan halus dari noise yang sama
//  - roughness: bagian lembap atau aus lebih mengilap, debu lebih kusam
//  - subsurface scattering: daun, rumput, dan kertas tembus cahaya
//  - cavity AO dan fresnel rim di pinggiran benda
// File ini juga mengganti bayangan three.js dengan bayangan yang tajam di
// dekat benda dan makin lembut menjauh. Harus dimuat sebelum bahan dibuat.
// ============================================================
import * as THREE from 'three';
import { fbm, derau, retak } from './tekstur.js';

const C = THREE.ShaderChunk;
const ganti = (n, a, b) => { if (!C[n].includes(a)) console.warn('poles: bagian shader tidak ditemukan di', n); C[n] = C[n].replace(a, b); };

// ---------- Subsurface scattering di perhitungan cahaya ----------
C.common += '\n vec3 cahayaAsli = vec3(0.0), arahSurya = vec3(0.0, 1.0, 0.0), sssWarna = vec3(1.0); float sssKuat = 0.0, bayangS = 1.0;\n';
ganti('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); cahayaAsli = directLight.color; arahSurya = directLight.direction;');
ganti('lights_fragment_begin', 'getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight ); cahayaAsli = directLight.color;');
ganti('lights_physical_pars_fragment', 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', /* glsl */ `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  bayangS = dot(directLight.color, vec3(1.0)) / max(dot(cahayaAsli, vec3(1.0)), 0.0001);
  if (sssKuat > 0.0) {                                     // cahaya menembus dari belakang + membungkus sisi gelap
    float tembus = pow(saturate(dot(geometryViewDir, -normalize(directLight.direction + geometryNormal * 0.35))), 3.0);
    float balut = max(0.0, saturate((dot(geometryNormal, directLight.direction) + 0.65) / 1.65) - dotNL);
    reflectedLight.directDiffuse += mix(cahayaAsli, directLight.color, 0.55) * sssWarna * (tembus * 1.9 + balut * 0.6) * sssKuat * BRDF_Lambert( material.diffuseColor );
  }`);

// ---------- Bayangan: tajam saat menempel, lembut saat jauh dari bendanya ----------
{
  const s = C.shadowmap_pars_fragment, a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');
  if (a > 0 && b > a) C.shadowmap_pars_fragment = `${s.slice(0, a)}#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 tx = vec2( 1.0 ) / shadowMapSize;
      float put = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
      float zR = 0.0, nR = 0.0;
      for (int i = 0; i < 8; i++) {                          // cari benda yang menghalangi
        float t = float(i) * 2.399963 + put, r = sqrt((float(i) + 0.5) / 8.0) * 7.0;
        float d = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * r * tx));
        if (d < shadowCoord.z) { zR += d; nR += 1.0; }
      }
      if (nR > 0.0) {
        float lebar = clamp((shadowCoord.z - zR / nR) * 189.0 * shadowRadius, 1.15, 10.0);   // makin jauh makin lebar
        shadow = 0.0;
        for (int i = 0; i < 16; i++) {
          float t = float(i) * 2.399963 + put, r = sqrt((float(i) + 0.5) / 16.0) * lebar;
          shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(t), sin(t)) * r * tx, shadowCoord.z);
        }
        shadow /= 16.0;
      }
      vec2 pg = smoothstep(vec2(0.5), vec2(0.42), abs(shadowCoord.xy - 0.5));                // memudar di batas jangkauan
      shadow = mix(1.0, shadow, pg.x * pg.y);
    ${s.slice(b)}`;
}

// ---------- Gambar noise: R gumpalan besar, G halus, B sel/retak, A butiran ----------
const tDerau = { value: null };
{
  const N = 256, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5) / N, v = (y + 0.5) / N;
    d.set([fbm(u, v, 4, 5, 21) * 255, fbm(u, v, 18, 3, 33) * 255, Math.min(1, retak(u, v, 14, 8) * 1.6) * 255, derau(u * 110, v * 110, 110, 5) * 255], (y * N + x) * 4);
  }
  const t = tDerau.value = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
}

const rimLangit = { value: new THREE.Color() }, lembap = { value: 0 }, rimSurya = { value: 1 };
export const mutu = { ringan: false };                    // mode Rendah: tanpa bump tambahan
export function temaPoles(tema) {
  rimLangit.value.set(tema.langit.cakrawala).multiplyScalar(tema.poles.rimLangit); rimSurya.value = tema.poles.rimSurya; lembap.value = tema.poles.lembap;
}

const TANAH_KOTOR = 'vec3(0.17, 0.125, 0.08)', LUMUT = 'vec3(0.13, 0.19, 0.055)';
// Variabel: c = warna, p = posisi dunia, o = posisi benda, nW = arah permukaan, q = uv dunia (meter), b = nomor acak benda
//           kasar (+ kusam, - mengilap), tinggi (tonjolan, meter), ao
const RESEP = {
  kayu: { rim: 0.35, g: `vec4 n = D(q * vec2(0.42, 0.05) + b * 7.0), m = D(q * 0.13 + b);
    c *= mix(0.62, 1.22, n.r) * mix(0.88, 1.1, b); c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.05, 1.0, 0.94), smoothstep(0.45, 0.75, m.r) * 0.55);   // kayu tua memudar abu-abu
    float kaki = smoothstep(1.5, 0.3, o.y + (n.g - 0.5) * 1.3); c = mix(c, ${LUMUT} * 0.8, kaki * 0.5 * (0.4 + lembap)); kasar = (n.g - 0.5) * 0.4 - kaki * lembap * 0.25; tinggi = n.a * 0.004 + n.r * 0.006; ao *= mix(1.0, 0.7, kaki);` },
  plester: { rim: 0.3, g: `vec4 n = D(q * vec2(0.5, 0.045) + b * 5.0), m = D(q * 0.16 + b * 3.0), h = D(q * 1.3);
    c *= mix(0.8, 1.06, m.r); c = mix(c, c * vec3(0.62, 0.59, 0.52), smoothstep(0.52, 0.84, n.r) * 0.65);            // aliran noda hujan
    float kaki = smoothstep(1.7, 0.25, o.y + (m.g - 0.5) * 1.8); c = mix(c, ${LUMUT} + 0.06, kaki * (0.35 + 0.3 * lembap));
    float rt = smoothstep(0.1, 0.02, D(q * 0.11 + 0.3).b) * smoothstep(0.5, 0.7, m.r); c *= 1.0 - rt * 0.45; kasar = (h.g - 0.5) * 0.25; tinggi = h.g * 0.007 + h.a * 0.002 - rt * 0.012; ao *= mix(1.0, 0.72, kaki);` },
  genteng: { rim: 0.6, g: `vec4 n = D(p.xz * 0.11 + b), h = D(q * 0.9);
    c *= mix(0.7, 1.28, h.g) * mix(vec3(0.86, 0.9, 1.05), vec3(1.12, 1.0, 0.92), b);
    float lm = smoothstep(0.52, 0.72, n.r + (h.g - 0.5) * 0.3) * (0.35 + lembap * 0.5) * smoothstep(0.2, 0.8, nW.y); c = mix(c, ${LUMUT} * 1.5, lm); kasar = lm * 0.45 + (h.r - 0.55) * 0.35; tinggi = lm * h.a * 0.02;` },
  jerami: { rim: 0.4, sss: 0.25, warna: [1, 0.75, 0.4], g: `vec4 n = D(q * vec2(1.4, 0.16) + b), m = D(p.xz * 0.12 + b);
    c *= mix(0.55, 1.3, n.g); float lm = smoothstep(0.5, 0.7, m.r); c = mix(c, ${LUMUT} * 1.7, lm * 0.55); tinggi = n.a * 0.03 + n.g * 0.03; ao *= mix(0.65, 1.0, n.a);` },
  batang: { rim: 0.3, g: `vec4 n = D(vec2(atan(o.z, o.x) * 0.5, o.y * 0.22) + b), m = D(q * 0.3 + b);
    c *= mix(0.45, 1.35, n.b * 0.6 + n.g * 0.5); c = mix(c, ${LUMUT} * 1.3, smoothstep(0.5, 0.75, m.r) * (0.3 + lembap * 0.4)); tinggi = n.b * 0.02; ao *= mix(0.55, 1.0, n.b); kasar = 0.1;` },
  daun: { rim: 0.35, sss: 1, warna: [1.15, 1.2, 0.42], g: `vec4 n = D(p.xz * 0.05 + p.y * 0.03 + b), h = D(q * 0.6);
    c *= mix(0.72, 1.25, n.r) * mix(vec3(0.9, 1.0, 0.88), vec3(1.14, 1.02, 0.8), b); c *= mix(0.6, 1.15, h.b); kasar = (h.g - 0.5) * 0.3 - 0.1 * lembap; tinggi = h.b * 0.05; ao *= mix(0.6, 1.0, h.b);` },
  kartu: { rim: 0.3, sss: 1.15, warna: [1.15, 1.2, 0.42], tanpaBump: true, g: `vec4 n = D(p.xz * 0.05 + p.y * 0.03 + b);
    c *= mix(0.75, 1.25, n.r) * mix(vec3(0.9, 1.0, 0.88), vec3(1.14, 1.02, 0.8), b); kasar = -0.12 - 0.15 * lembap;` },
  bunga: { rim: 0.3, sss: 1.0, warna: [1.2, 0.72, 0.85], tanpaBump: true, g: 'vec4 n = D(p.xz * 0.06 + p.y * 0.05 + b); c *= mix(vec3(0.84, 0.72, 0.8), vec3(1.1, 1.06, 1.06), n.r); kasar = 0.0;' },
  rumput: { rim: 0.15, sss: 0.9, warna: [1.15, 1.2, 0.4], tanpaBump: true, g: 'vec4 n = D(p.xz * 0.045), m = D(p.xz * 0.35); c *= mix(vec3(0.62, 0.72, 0.6), vec3(1.25, 1.12, 0.82), n.r) * mix(0.8, 1.15, m.g);' },
  batu: { rim: 0.35, g: `vec4 n = D(q * 0.1 + b), h = D(q * 0.75);
    c *= mix(0.62, 1.2, n.r) * mix(0.82, 1.14, h.g); c = mix(c, ${LUMUT} * 1.35, smoothstep(0.48, 0.72, n.g * 0.5 + n.r * 0.6) * (0.35 + 0.35 * lembap)); tinggi = h.b * 0.015 + h.a * 0.004; kasar = (h.g - 0.5) * 0.35; ao *= mix(0.7, 1.0, h.b);` },
  rinci: { rim: 0.45, g: `vec4 n = D(q * 0.6 + b), h = D(q * vec2(1.6, 0.35) + b * 3.0);
    c *= mix(0.78, 1.12, n.g); c = mix(c, c * vec3(0.72, 0.52, 0.38), smoothstep(0.62, 0.85, h.r) * 0.6); kasar = (h.g - 0.45) * 0.5; tinggi = n.a * 0.0015;` },
  cat: { rim: 0.7, g: `vec4 n = D(q * 0.5 + b), h = D(q * vec2(1.3, 0.2) + b);
    c *= mix(0.86, 1.06, n.r); c = mix(c, c * 0.5, smoothstep(0.66, 0.85, h.r) * 0.6 * smoothstep(2.6, 0.2, o.y)); kasar = smoothstep(0.45, 0.8, n.g) * 0.4;` },
  mobil: { rim: 0.8, g: 'vec4 n = D(o.xz * 0.8 + o.y); c *= mix(0.93, 1.04, n.r); float db = smoothstep(0.75, 0.3, o.y); c = mix(c, vec3(0.2, 0.19, 0.18), db * 0.22 * n.g); kasar = db * 0.25; ao *= mix(1.0, 0.65, db);' },
  tanah: { rim: 0.12, sss: 0.12, warna: [1.1, 1.1, 0.5], g: `vec4 a = D(p.xz * 0.006), n = D(p.xz * 0.034 + 0.37), h = D(p.xz * 0.27), t = D(q * 0.09);
    c *= mix(0.7, 1.24, a.r * 0.55 + n.r * 0.45) * mix(0.84, 1.14, h.g); c = mix(c, c * vec3(1.32, 1.12, 0.62), smoothstep(0.45, 0.68, n.g) * 0.45);          // rumput kering
    float lepas = smoothstep(0.6, 0.72, n.r + (h.g - 0.5) * 0.35); c = mix(c, ${TANAH_KOTOR} * mix(0.8, 1.7, h.g), lepas * 0.6);                              // tanah terbuka
    float tebing = smoothstep(0.93, 0.8, nW.y + (h.r - 0.5) * 0.14); vec3 bt = mix(vec3(0.2, 0.19, 0.18), vec3(0.42, 0.4, 0.37), t.r) * mix(0.55, 1.1, t.b); c = mix(c, bt, tebing * 0.85);   // batu di lereng curam
    tinggi = h.g * 0.09 + h.a * 0.02 + tebing * t.b * 0.3; kasar = lepas * -0.12 * lembap + (h.g - 0.5) * 0.2; ao *= mix(0.72, 1.0, h.g) * mix(1.0, mix(0.5, 1.0, t.b), tebing);` },
  trotoar: { rim: 0.12, g: `vec4 n = D(p.xz * 0.05), h = D(p.xz * 0.4);
    c *= mix(0.66, 1.18, n.r) * mix(0.86, 1.1, h.g); float bs = smoothstep(0.5, 0.66, n.g) * lembap; c *= 1.0 - bs * 0.35; kasar = -bs * 0.4 + (h.g - 0.5) * 0.3; tinggi = h.g * 0.006;` },
  jalan: { rim: 0, tanpaBump: true, g: 'vec4 n = D(p.xz * 0.021), h = D(p.xz * 0.19); c *= mix(0.78, 1.16, n.r) * mix(0.9, 1.08, h.g); kasar = (n.g - 0.5) * 0.3 - smoothstep(0.62, 0.75, h.r) * 0.18;' },
  fasad: { rim: 0.35, g: `vec4 n = D(q * vec2(0.22, 0.018) + b * 9.0), m = D(q * 0.06 + b), h = D(q * 0.8);
    float dd = 1.0 - smoothstep(0.3, 0.7, texture2D(metalnessMap, vMetalnessMapUv).b);                      // dinding, bukan kaca
    c *= mix(1.0, mix(0.66, 1.16, m.r), dd); c = mix(c, c * vec3(0.46, 0.43, 0.4), smoothstep(0.48, 0.8, n.r) * 0.7 * dd);      // jelaga mengalir dari ambang
    vec2 fl = fract(vFas); c *= mix(1.0, mix(0.72, 1.0, smoothstep(0.0, 0.1, fl.y) * smoothstep(1.0, 0.93, fl.y)), dd * (1.0 - vDatar)); tinggi = (h.g * 0.01 + h.a * 0.003) * dd; kasar = (h.g - 0.5) * 0.35 * dd - 0.2 * lembap * smoothstep(0.55, 0.8, n.r) * dd;` },
};

const PARS_V = 'varying vec3 vPt, vPo; varying float vBnh;\n';
const PARS_F = /* glsl */ `varying vec3 vPt, vPo; varying float vBnh; uniform sampler2D tDerau; uniform vec3 rimLangit; uniform float rimSurya, lembap;
  float plKasar, plTinggi, plAo;
  vec4 D(vec2 u) { return texture2D(tDerau, u); }
  vec3 tonjolkan(vec3 n, float h) {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, n), r2 = cross(n, px); float det = dot(px, r1);
    vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g);
  }
`;
// opsi: { rim, sss } menimpa resep
export function poles(bahan, jenis, opsi = {}) {
  const r = { ...RESEP[jenis], ...opsi }, lama = bahan.onBeforeCompile, kunciLama = Object.hasOwn(bahan, 'customProgramCacheKey') ? bahan.customProgramCacheKey() : '';
  const f = (x) => Number(x).toFixed(3);
  bahan.onBeforeCompile = (s, renderer) => {
    lama?.call(bahan, s, renderer);
    Object.assign(s.uniforms, { tDerau, rimLangit, rimSurya, lembap });
    s.vertexShader = PARS_V + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec4 w = vec4(transformed, 1.0); vPo = position; vBnh = 0.37;
      #ifdef USE_INSTANCING
        w = instanceMatrix * w; vBnh = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 4375.85); vBnh = floor(vBnh * 255.0) / 255.0;
      #endif
        vPt = (modelMatrix * w).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${PARS_F}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 c = diffuseColor.rgb, p = vPt, o = vPo, nW = inverseTransformDirection(normalize(vNormal), viewMatrix); float b = vBnh, kasar = 0.0, tinggi = 0.0, ao = 1.0;
          vec2 q = abs(nW.y) > 0.72 ? p.xz : abs(nW.x) > abs(nW.z) ? p.zy : p.xy;
          ${r.g}
          diffuseColor.rgb = max(c, vec3(0.0)); plKasar = kasar; plTinggi = tinggi; plAo = ao; }
        ${r.sss ? `sssKuat = ${f(r.sss)}; sssWarna = vec3(${r.warna.map(f).join(',')});` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + plKasar, 0.05, 1.0);
        ${jenis !== 'jalan' ? `#ifdef USE_ROUGHNESSMAP
          plAo *= texture2D(roughnessMap, vRoughnessMapUv).r;
        #endif` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${jenis === 'kartu' || jenis === 'bunga' ? 'normal = normalize(vNormal);' : ''}
        ${r.tanpaBump || mutu.ringan ? '' : 'normal = tonjolkan(normal, plTinggi * smoothstep(60.0, 12.0, length(vViewPosition)));'}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= plAo; reflectedLight.indirectSpecular *= plAo; reflectedLight.directDiffuse *= mix(1.0, plAo, 0.4); reflectedLight.directSpecular *= plAo;`)
      .replace('#include <opaque_fragment>', `${r.rim ? `{
          vec3 vA = normalize(vViewPosition); float fr = pow(1.0 - saturate(dot(normal, vA)), 4.0);        // fresnel: hanya di pinggiran
          float lawan = saturate(dot(-vA, arahSurya));                                                      // paling kuat saat melawan matahari
          outgoingLight += fr * ${f(r.rim)} * (rimLangit * plAo + cahayaAsli * bayangS * rimSurya * (0.06 + 0.5 * lawan * lawan)) * (0.35 + diffuseColor.rgb);
        }` : ''}
        #include <opaque_fragment>`);
  };
  bahan.customProgramCacheKey = () => `${kunciLama}|poles-${jenis}-${JSON.stringify(opsi)}-${mutu.ringan}`;
  return bahan;
}
