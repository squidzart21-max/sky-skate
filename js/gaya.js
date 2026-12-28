// ============================================================
// Gaya anime: bayangan bertingkat (toon), garis tepi, kilau rambut,
// serta rambut dan baju yang tertiup angin.
// ============================================================
import * as THREE from 'three';

// Bayangan 2 tingkat dengan peralihan tipis, seperti gambar cel anime
export const gradienToon = (() => {
  const n = 64, data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = THREE.MathUtils.smoothstep(i / (n - 1), 0.47, 0.54);
    const v = Math.round(THREE.MathUtils.lerp(105, 255, t));
    data.set([v, v, v, 255], i * 4);
  }
  const tex = new THREE.DataTexture(data, n, 1);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
})();

// Dipakai bersama oleh semua bahan yang terkena angin
export const angin = {
  uWaktu: { value: 0 },
  uAngin: { value: new THREE.Vector3(0, 0, -1) }, // arah angin di ruang dunia
  uKuat: { value: 0.3 },                          // 0..1
};

// Atribut _angin di model: x = rambut, y = ujung baju, z = tanda rambut
const DEKLARASI = /* glsl */ `
  attribute vec4 _angin;
  uniform float uWaktu, uKuat;
  uniform vec3 uAngin;
`;
const TIUP = /* glsl */ `
  {
    mat3 mm = mat3(modelMatrix);
    float sk = length(mm[0]);
    vec3 arahL = transpose(mm) * uAngin / (sk * sk);          // arah angin di ruang model
    vec3 atasL = transpose(mm) * vec3(0.0, 1.0, 0.0) / (sk * sk);
    arahL = normalize(arahL); atasL = normalize(atasL);
    vec3 sisiL = normalize(cross(arahL, atasL));
    float helai = sin(atan(position.x, position.z) * 11.0) * 0.5 + 0.5;   // tiap helai beda gerakan
    float t = uWaktu * (6.0 + 9.0 * uKuat);
    float g1 = sin(t - position.y * 55.0 + helai * 4.0);
    float g2 = sin(t * 1.63 - position.y * 85.0 + position.x * 60.0 + helai * 2.5);
    float r = _angin.x;
    transformed += r * (arahL * uKuat * (0.034 + 0.026 * helai + 0.010 * g1)
                      + atasL * uKuat * (0.006 + 0.022 * helai + 0.012 * g2)
                      + sisiL * (0.003 + 0.010 * uKuat) * g1);
    float b = _angin.y;
    float k1 = sin(t * 1.25 + position.y * 70.0 + position.x * 45.0);
    float k2 = sin(t * 1.9 - position.x * 80.0 + position.z * 60.0);
    transformed += b * (arahL * uKuat * (0.010 + 0.005 * k1)
                      + sisiL * uKuat * 0.005 * k2 + atasL * uKuat * 0.003 * k1);
  }
`;

function pasangAngin(shader) {
  Object.assign(shader.uniforms, angin);
  shader.vertexShader = DEKLARASI + shader.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + TIUP);
}

// Bahan toon dari tekstur asli model
export function bahanToon(asal, { berangin = false, cahayaTepi = 0.55, samaran = null } = {}) {
  const b = new THREE.MeshToonMaterial({ map: asal.map, color: asal.color, gradientMap: gradienToon });
  b.onBeforeCompile = (s) => {
    if (berangin) {
      pasangAngin(s);
      s.vertexShader = 'varying vec3 vAsal; varying float vRambut;\n' + s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vAsal = position; vRambut = _angin.z;');
    }
    const glsl = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`; };
    // samaran: warna rambut dan kaus lain untuk lawan, tanpa model baru
    if (berangin && samaran) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        float lum = dot(diffuseColor.rgb, vec3(0.333));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(samaran.rambut)} * (0.62 + lum * 9.0), smoothstep(0.35, 0.7, vRambut));
        float kaus = smoothstep(0.075, 0.04, lum) * smoothstep(0.605, 0.62, vAsal.y) * smoothstep(0.845, 0.83, vAsal.y) * (1.0 - vRambut);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(samaran.kaus)} * (0.72 + lum * 9.0), kaus);
      }`);
    s.fragmentShader = (berangin ? 'varying vec3 vAsal; varying float vRambut;\n' : '') + s.fragmentShader
      .replace('#include <opaque_fragment>', /* glsl */ `
        vec3 arahLihat = normalize(vViewPosition);
        float tepi = 1.0 - max(dot(normal, arahLihat), 0.0);
        // cahaya langit di tepi badan
        outgoingLight += vec3(0.75, 0.88, 1.0) * smoothstep(0.62, 0.74, tepi) * ${cahayaTepi.toFixed(2)}
                       * (0.25 + 0.75 * diffuseColor.rgb);
        ${berangin ? `
        // kilau melingkar di rambut, khas anime
        float sudut = atan(vAsal.x, vAsal.z + 0.015);
        float pita = vAsal.y - 0.925 - 0.0055 * sin(sudut * 17.0) - 0.003 * sin(sudut * 41.0);
        float kilau = smoothstep(0.0095, 0.0065, abs(pita)) * smoothstep(0.5, 0.95, vRambut) * smoothstep(0.75, 0.45, tepi);
        outgoingLight += vec3(0.19, 0.17, 0.30) * kilau;` : ''}
        #include <opaque_fragment>`);
  };
  b.customProgramCacheKey = () => `toon-${berangin}-${cahayaTepi}-${samaran ? samaran.rambut + '-' + samaran.kaus : ''}`;
  return b;
}

// Rata-ratakan normal di titik kembar supaya garis tepi tidak bolong
function normalHalus(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, peta = new Map();
  const kunci = new Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
    kunci[i] = k;
    let v = peta.get(k);
    if (!v) peta.set(k, v = [0, 0, 0]);
    v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i);
  }
  const hasil = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = peta.get(kunci[i]), l = Math.hypot(...v) || 1;
    hasil[i * 3] = v[0] / l; hasil[i * 3 + 1] = v[1] / l; hasil[i * 3 + 2] = v[2] / l;
  }
  return new THREE.BufferAttribute(hasil, 3);
}

// Garis tepi: salinan model yang sedikit membesar, hanya sisi belakangnya terlihat
export function tambahGarisTepi(mesh, { berangin = false, tebal = 0.0016, warna = 0x2b2140 } = {}) {
  const geo = new THREE.BufferGeometry();
  geo.index = mesh.geometry.index;
  for (const n in mesh.geometry.attributes) geo.setAttribute(n, mesh.geometry.attributes[n]);
  geo.setAttribute('normal', normalHalus(mesh.geometry));
  const bahan = new THREE.MeshBasicMaterial({ color: warna, side: THREE.BackSide });
  bahan.onBeforeCompile = (s) => {
    if (berangin) pasangAngin(s);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', /* glsl */ `
      #include <project_vertex>
      #ifdef USE_SKINNING
        vec3 nTepi = objectNormal;
      #else
        vec3 nTepi = normal;
      #endif
      mvPosition.xyz += normalize(normalMatrix * nTepi) * (${tebal.toFixed(5)} * -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;`);
  };
  bahan.customProgramCacheKey = () => `tepi-${berangin}-${tebal}`;
  let g;
  if (mesh.isSkinnedMesh) {
    g = new THREE.SkinnedMesh(geo, bahan);
    g.bind(mesh.skeleton, mesh.bindMatrix);
  } else {
    g = new THREE.Mesh(geo, bahan);
  }
  g.position.copy(mesh.position); g.quaternion.copy(mesh.quaternion); g.scale.copy(mesh.scale);
  g.frustumCulled = false;
  mesh.parent.add(g);
  return g;
}
