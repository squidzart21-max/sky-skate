// ============================================================
// Kabut volumetrik: kabut menebal di tempat rendah dan bercahaya
// ke arah matahari. Berlaku untuk semua bahan bawaan three.js.
// Harus dimuat sebelum bahan apa pun dibuat.
// ============================================================
import * as THREE from 'three';

// Float32Array sengaja dipakai: nilainya dibagi ke semua bahan tanpa disalin
export const kabut = {
  kabutArah: { value: new Float32Array([0, 1, 0, 0]) },     // arah matahari + kuat
  kabutWarna: { value: new Float32Array([1, 1, 1, 0]) },    // warna cahaya di udara
  kabutRendah: { value: new Float32Array([0, 0.1, 0, 0]) }, // dasar, laju menipis, kepadatan
};
export const GLSL_KABUT = /* glsl */ `
  uniform vec4 kabutArah, kabutWarna, kabutRendah;
  vec4 hitungKabut(vec3 p, vec3 dasar, float dekat, float jauh, float dalam) {
    vec3 a = p - cameraPosition; float j = length(a);
    float h = exp(-max((p.y + cameraPosition.y) * 0.5 - kabutRendah.x, 0.0) * kabutRendah.y);
    float f = 1.0 - (1.0 - smoothstep(dekat, jauh, dalam)) * exp(-j * kabutRendah.z * h);
    float m = max(dot(a / max(j, 0.001), kabutArah.xyz), 0.0);
    return vec4(dasar + kabutWarna.rgb * (pow(m, 5.0) * 0.55 + pow(m, 40.0) * 0.6) * kabutArah.w, f);
  }
`;
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vKabut;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vKabut = (inverse(viewMatrix) * vec4(mvPosition.xyz, 1.0)).xyz;\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vFogDepth; varying vec3 vKabut;\n${GLSL_KABUT}\n#endif`;
C.fog_fragment = '#ifdef USE_FOG\n vec4 kb = hitungKabut(vKabut, fogColor, fogNear, fogFar, vFogDepth); gl_FragColor.rgb = mix(gl_FragColor.rgb, kb.rgb, kb.a);\n#endif';
for (const n of ['basic', 'lambert', 'toon', 'standard', 'physical', 'phong']) Object.assign(THREE.ShaderLib[n].uniforms, kabut);
