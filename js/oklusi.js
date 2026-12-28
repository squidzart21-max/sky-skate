// ============================================================
// Ambient occlusion: sela-sela benda digelapkan berdasarkan kedalaman
// layar. Dihitung di setengah resolusi, dihaluskan, lalu ditempel.
// ============================================================
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class PassOklusi extends Pass {
  constructor(kamera) {
    super();
    this.kamera = kamera; this.kuat = 1; this.jauh = 90;
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.a = rt(); this.b = rt();
    const bahan = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    this.hitung = bahan(/* glsl */ `
      uniform sampler2D tDalam; uniform mat4 balik; uniform vec2 piksel; uniform float skala, jauh; varying vec2 vUv;
      vec3 pos(vec2 u) { vec4 p = balik * vec4(vec3(u, texture2D(tDalam, u).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      void main() {
        vec3 p = pos(vUv); float z = -p.z;
        if (z > jauh) { gl_FragColor = vec4(1.0, z, 0.0, 1.0); return; }
        vec3 l = p - pos(vUv - vec2(piksel.x, 0.0)), r = pos(vUv + vec2(piksel.x, 0.0)) - p, d = p - pos(vUv - vec2(0.0, piksel.y)), u = pos(vUv + vec2(0.0, piksel.y)) - p;
        vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
        float put = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, a = 0.0;
        const int N = 14; float R = 0.55 + z * 0.018, R2 = R * R, rs = min(R * skala / z, 0.22);
        for (int i = 0; i < N; i++) {
          float k = (float(i) + 0.5) / float(N), t = k * 6.2831853 * 5.0 + put;
          vec3 v = pos(vUv + vec2(cos(t), sin(t)) * k * rs * vec2(piksel.x / piksel.y, 1.0)) - p; float vv = dot(v, v), f = max(R2 - vv, 0.0);
          a += f * f * f * max((dot(v, n) - 0.012 - z * 0.0016) / (vv + 0.01), 0.0);
        }
        gl_FragColor = vec4(max(0.0, 1.0 - a * 3.6 / (R2 * R2 * R * float(N))), z, 0.0, 1.0);
      }`, { tDalam: { value: null }, balik: { value: new THREE.Matrix4() }, piksel: { value: new THREE.Vector2() }, skala: { value: 1 }, jauh: { value: 90 } });
    this.haluskan = bahan(/* glsl */ `
      uniform sampler2D tAo; uniform vec2 arah; varying vec2 vUv;
      void main() {
        vec2 c = texture2D(tAo, vUv).rg; float s = c.r, w = 1.0;
        for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec2 t = texture2D(tAo, vUv + arah * float(i)).rg; float k = exp(-float(i * i) * 0.09) * max(0.0, 1.0 - abs(t.g - c.g) / (0.06 + c.g * 0.025)); s += t.r * k; w += k; }
        gl_FragColor = vec4(s / w, c.g, 0.0, 1.0);
      }`, { tAo: { value: null }, arah: { value: new THREE.Vector2() } });
    this.tempel = bahan(/* glsl */ `
      uniform sampler2D tDiffuse, tAo; uniform float kuat, jauh; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tDiffuse, vUv); vec2 a = texture2D(tAo, vUv).rg;
        float k = kuat * smoothstep(jauh, jauh * 0.35, a.g) * (1.0 - smoothstep(0.8, 1.8, max(c.r, max(c.g, c.b))));   // benda yang menyala tidak ikut gelap
        float g = mix(1.0, a.r * a.r * 0.6 + a.r * 0.4, k);
        gl_FragColor = vec4(c.rgb * g * mix(vec3(0.94, 0.95, 1.04), vec3(1.0), g), c.a);   // sela sedikit kebiruan
      }`, { tDiffuse: { value: null }, tAo: { value: null }, kuat: { value: 1 }, jauh: { value: 90 } });
    this.layar = new FullScreenQuad();
  }
  setSize(w, h) { const a = Math.max(4, w >> 1), b = Math.max(4, h >> 1); this.a.setSize(a, b); this.b.setSize(a, b); }
  render(renderer, tulis, baca) {
    const L = this.layar, h = this.hitung.uniforms, k = this.kamera, s = this.haluskan.uniforms, t = this.tempel.uniforms;
    h.tDalam.value = baca.depthTexture; h.balik.value.copy(k.projectionMatrixInverse); h.piksel.value.set(1 / this.a.width, 1 / this.a.height); h.skala.value = k.projectionMatrix.elements[5] * 0.5; h.jauh.value = t.jauh.value = this.jauh;
    L.material = this.hitung; renderer.setRenderTarget(this.a); L.render(renderer);
    L.material = this.haluskan;
    s.tAo.value = this.a.texture; s.arah.value.set(1 / this.a.width, 0); renderer.setRenderTarget(this.b); L.render(renderer);
    s.tAo.value = this.b.texture; s.arah.value.set(0, 1 / this.a.height); renderer.setRenderTarget(this.a); L.render(renderer);
    t.tDiffuse.value = baca.texture; t.tAo.value = this.a.texture; t.kuat.value = this.kuat;
    L.material = this.tempel; renderer.setRenderTarget(this.renderToScreen ? null : tulis); L.render(renderer);
  }
}
