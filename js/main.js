// ============================================================
// Sky Skate: 4 map Jepang, mode Race dan Endless
// ============================================================
import * as THREE from 'three';
import './kabut.js';                 // harus paling awal: mengubah kabut bawaan three.js
import { mutu } from './poles.js';   // juga awal: mengubah bayangan dan cahaya bawaan three.js
import { PassOklusi } from './oklusi.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as salinModel } from 'three/addons/utils/SkeletonUtils.js';
import { buatObrolan } from './obrolan.js';
import { buatPotret } from './potret.js';
import { buatKeadaan, langkah, tekanLompat } from './fisika.js';
import { buatRintangan, pikirBot, MOBIL } from './rintangan.js';
import { JALUR, SEBELUM, buatLintasan } from './jalur.js';
import { bangunJalan, buangObjek } from './jalan.js';
import { buatGambarRintangan, buatGerbang } from './gambarRintangan.js';
import { Pengendara, halus } from './pengendara.js';
import { buatSuara } from './suara.js';
import { buatMusik } from './musik.js';
import { HP } from './tekstur.js';
import { angin, bahanToon, tambahGarisTepi } from './gaya.js';
import { buatDunia } from './dunia.js';
import { buatCermin, LAPIS_TANPA_CERMIN } from './cermin.js';
import { buatLapisAkhir } from './pasca.js';
import { buatLampuPapan, buatGarisAngin, LAMPU } from './efek.js';
import { MOTIF, gambarMotif, pisahDek, pasangMotif } from './motif.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const TINGGI_KARAKTER = 1.7;   // meter
const UKURAN_PAPAN = { panjang: 0.98, lebar: 0.26, tinggi: 0.135 }; // meter, ukuran longboard asli
// Karakter yang bisa dipilih. Yang tidak dipilih jadi lawan. lampu = kunci warna lampu papan di jalur.js, baju = daftar setelan, redup = pengali warna (baju putih Vinz supaya tidak silau)
const KARAKTER = {
  acaz: { nama: 'Acaz', lampu: 'papan', baju: {
    asli: { nama: 'Mixtape Rebel', file: 'models/pemain.glb', redup: 0xffffff },
    navy: { nama: 'Midnight Drifter', file: 'models/acaz-navy.glb', redup: 0xffffff },
    blue: { nama: 'City Explorer', file: 'models/acaz-blue.glb?v=2', redup: 0xf0f0f4 },
  } },
  vinz: { nama: 'Vinz', lampu: 'papanLawan', baju: {
    asli: { nama: 'Off-Duty Dreamer', file: 'models/vinz.glb', redup: 0xc4c6d0 },
    orange: { nama: 'Sunset Chaser', file: 'models/vinz-orange.glb', redup: 0xf0f0f4 },
    navy: { nama: 'Vinyl Collector', file: 'models/vinz-navy.glb', redup: 0xf0f0f4 },
  } },
};
// Menambah setelan baru: taruh GLB di models/, gambar kecil di gambar/baju-<karakter>-<id>.jpg, lalu tambah satu baris di atas.
const { smoothstep, clamp } = THREE.MathUtils;
const el = (id) => document.getElementById(id);
const simpananLokal = {
  baca(n, d) { try { return JSON.parse(localStorage.getItem(n)) ?? d; } catch { return d; } },
  tulis(n, v) { try { localStorage.setItem(n, JSON.stringify(v)); } catch { /* penyimpanan diblokir */ } },
};

// ---------- Renderer, scene, kamera ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.info.autoReset = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 3200);
camera.layers.enable(LAPIS_TANPA_CERMIN);
scene.add(camera);
const cermin = buatCermin(), lapisAkhir = buatLapisAkhir();

// ---------- Keadaan permainan ----------
let kualitas = HP ? 'rendah' : 'tinggi';
try { kualitas = localStorage.getItem('skySkateKualitas') || kualitas; } catch { /* abaikan */ }
let tahap = 'memuat';   // memuat -> siap -> hitung -> main <-> jatuh -> hasil
let jeda = false, waktu = 0;
let mode = simpananLokal.baca('skySkateMode', 'race');          // 'race' | 'endless'
let karakter = simpananLokal.baca('skySkateKarakter', 'acaz');  // pilihan di menu
if (!Object.hasOwn(KARAKTER, karakter)) karakter = 'acaz';
const baju = {};                                                // setelan pilihan tiap karakter
for (const id in KARAKTER) { const b = simpananLokal.baca('skySkateBaju', {})?.[id]; baju[id] = Object.hasOwn(KARAKTER[id].baju, b) ? b : 'asli'; }
let pilihanLampu = simpananLokal.baca('skySkateLampu', 'map');   // 'map' = ikut warna map, atau salah satu LAMPU
if (!Object.hasOwn(LAMPU, pilihanLampu)) pilihanLampu = 'map';
let motif = simpananLokal.baca('skySkateMotif', 'asli');         // 'asli' = gambar bawaan papan, atau salah satu MOTIF
if (!Object.hasOwn(MOTIF, motif)) motif = 'asli';
let nomorJalur = clamp(simpananLokal.baca('skySkateJalur', 0) | 0, 0, JALUR.length - 1);
let k = buatKeadaan(), kLawan = buatKeadaan();
let hitungMundur = 0, waktuBalap = 0, kebal = 0, kebalLawan = 0;
let skorTrik = 0, combo = 0, sisaCombo = 0, lamaSlide = 0, jumlahFlip = 0, grupTerakhir = 0, ronde = 1;
let selesaiLawan = 0;
const rekor = simpananLokal.baca('skySkateRekor', { race: {}, endless: {} });
const ingatanLawan = {}, ingatanPemain = {};
const musik = buatMusik(HP), suara = buatSuara((ctx, keluar) => musik.mulai(ctx, keluar));

// ---------- Jalur dan dunia ----------
let jalan, dunia, gerbang;
function bangunJalur(nomor) {
  if (jalan) { buangObjek(jalan.grup); buangObjek(dunia.grup); buangObjek(gerbang); dunia.buang(); }
  nomorJalur = nomor;
  const tema = JALUR[nomor];
  jalan = bangunJalan(tema, cermin);
  scene.add(jalan.grup);
  dunia = buatDunia(scene, jalan, tema, renderer);
  lapisAkhir.pakaiTema(tema);
  bloom.strength = tema.akhir.bloom; oklusi.kuat = tema.oklusi; renderer.toneMappingExposure = tema.eksposur * 0.95;
  terapkanLampu(tema); gambarRintangan.pakaiTema(tema);
  suara.aturHujan(tema.cuaca.hujan); musik.putar(tema.id);
  gerbang = new THREE.Group();                         // garis mulai di puncak, garis finis di bawah
  gerbang.add(buatGerbang(jalan, 0, 'START'), buatGerbang(jalan, jalan.panjang, 'FINISH'));
  scene.add(gerbang);
  terapkanKualitas();
}
const rintangan = buatRintangan();
const gambarRintangan = buatGambarRintangan(scene);
const garisAngin = buatGarisAngin(camera);

// ---------- Pemain dan lawan ----------
const pengendara = {}, lampu = {};
for (const id in KARAKTER) {
  pengendara[id] = new Pengendara(scene); pengendara[id].id = id;
  lampu[id] = buatLampuPapan(scene, pengendara[id].papan, KARAKTER[id].lampu);
}
const idLain = (id) => (id === 'acaz' ? 'vinz' : 'acaz');
let pemain = pengendara[karakter], lawan = pengendara[idLain(karakter)];
let lampuPapan = lampu[pemain.id], lampuLawan = lampu[lawan.id];
// papan pemain memakai pilihan di menu Board, papan lawan tetap bawaan
function terapkanLampu(tema = JALUR[nomorJalur]) { lampuPapan.pakaiTema(tema, LAMPU[pilihanLampu]); lampuLawan.pakaiTema(tema); }
function terapkanMotif() { pasangMotif(pemain.papan, motif); pasangMotif(lawan.papan, 'asli'); }
const namaLawan = () => KARAKTER[idLain(karakter)].nama;
lawan.akar.visible = lawan.bayangan.visible = false;
// papan nama di atas kepala lawan
const papanNama = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false, fog: false }));
papanNama.scale.set(0.13, 0.049, 1); papanNama.position.y = 2.15; papanNama.renderOrder = 6;
function pasangPapanNama() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#d81f45'; x.beginPath(); x.roundRect(48, 8, 160, 58, 14); x.fill();
  x.beginPath(); x.moveTo(114, 64); x.lineTo(142, 64); x.lineTo(128, 84); x.fill();
  x.fillStyle = '#fff'; x.font = 'italic 900 42px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(KARAKTER[lawan.id].nama, 128, 39);
  papanNama.material.map?.dispose();
  papanNama.material.map = new THREE.CanvasTexture(c); papanNama.material.map.colorSpace = THREE.SRGBColorSpace;
  papanNama.material.needsUpdate = true;
  lawan.akar.add(papanNama);
}
pasangPapanNama();

const manager = new THREE.LoadingManager();
manager.onProgress = (_url, dimuat, total) => { el('bar-isi').style.width = `${(dimuat / total) * 100}%`; };
const loader = new GLTFLoader(manager);
const muat = (url) => new Promise((ok) => loader.load(url, ok, undefined, () => ok(null)));

// Samakan ukuran, beri bahan toon dan garis tepi, lalu kunci pinggul di atas papan
function siapkanKarakter(gltf, tinggiPapan, redup = 0xffffff) {
  const model = gltf.scene, daftar = [];
  const tinggi = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y;
  model.scale.setScalar(TINGGI_KARAKTER / tinggi);
  model.position.y = -new THREE.Box3().setFromObject(model).min.y + tinggiPapan;
  model.traverse((o) => { if (o.isMesh) daftar.push(o); });
  for (const o of daftar) {
    const berangin = !!o.geometry.attributes._angin;   // tanda rambut & baju di file GLB
    o.frustumCulled = false;
    o.material = bahanToon(o.material, { berangin }); o.material.color.set(redup);
    o.castShadow = true;
    tambahGarisTepi(o, { berangin });
  }
  gltf.animations.forEach((clip) => clip.tracks.forEach((track) => {
    if (track.name.endsWith('Hips.position')) {
      const v = track.values, x0 = v[0], z0 = v[2];
      for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; }
    }
  }));
  return model;
}

// Karakter kedua dimuat di belakang layar setelah menu terbuka, supaya loading awal lebih cepat
let lawanSiap = false, janjiLawan = Promise.resolve();
const lemari = {};                                       // setelan yang sudah dimuat: lemari[karakter][setelan]
let tinggiDek = 0.12;
for (const id in KARAKTER) lemari[id] = {};
async function muatLawan(modelPemain, klipPemain, tinggiPapan) {
  const p = lawan, pilihan = baju[p.id], data = KARAKTER[p.id].baju[pilihan];
  const g = await new Promise((ok) => new GLTFLoader().load(data.file, ok, undefined, () => ok(null)));
  if (g) lemari[p.id][pilihan] = p.pasangKarakter(siapkanKarakter(g, tinggiPapan, data.redup), g.animations, tinggiPapan);
  else {
    // cadangan kalau file GLB-nya tidak ada: model pemain dengan warna rambut dan kaus berbeda
    const m = salinModel(modelPemain);
    m.traverse((o) => {
      if (o.isMesh && o.material.isMeshToonMaterial) o.material = bahanToon(o.material, { berangin: !!o.geometry.attributes._angin, samaran: { rambut: 0xffc861, kaus: 0xe2384f } });
      if (o.isMesh) o.frustumCulled = false;
    });
    p.pasangKarakter(m, klipPemain, tinggiPapan);
  }
  lawanSiap = true;
  if (tahap === 'siap') { terapkanKarakter(); terapkanBaju(); fotoLawan(); }   // pilihan yang ditekan saat masih memuat
}

// Setelan baju: hanya diunduh saat pertama kali dipilih
let memuatBaju = '';
async function pilihBaju(id, b) {
  if (baju[id] === b) return;
  baju[id] = b; simpananLokal.tulis('skySkateBaju', baju); suara.ketuk(590, 0.25);
  if (!lemari[id][b]) {
    const kunci = `${id}/${b}`, data = KARAKTER[id].baju[b];
    memuatBaju = kunci; perbaruiBaju();
    const g = await new Promise((ok) => new GLTFLoader().load(data.file, ok, undefined, () => ok(null)));
    if (memuatBaju === kunci) memuatBaju = '';
    if (!g) { if (baju[id] === b) { baju[id] = 'asli'; simpananLokal.tulis('skySkateBaju', baju); } pesan('Could not load this outfit', 1800); perbaruiBaju(); return; }
    lemari[id][b] ||= { gltf: g };                      // disiapkan nanti, saat karakternya sedang berdiri di menu
  }
  terapkanBaju(); perbaruiBaju();
}
function terapkanBaju() {
  if (tahap !== 'siap') return;                         // jangan ganti baju di tengah permainan
  for (const id in KARAKTER) {
    const p = pengendara[id], b = baju[id], set = lemari[id][b];
    if (!set || !p.model || p.model === set.model) continue;
    p.pulih();
    if (set.gltf) lemari[id][b] = p.pasangKarakter(siapkanKarakter(set.gltf, tinggiDek, KARAKTER[id].baju[b].redup), set.gltf.animations, tinggiDek);
    else p.pakai(set);
    p.pulih();
  }
}

// Pilihan karakter di menu: pemain dan lawan bertukar peran
function pilihKarakter(id) {
  if (id === karakter) return;
  karakter = id; simpananLokal.tulis('skySkateKarakter', id); perbaruiMenu();
  if (lawanSiap) { terapkanKarakter(); suara.ketuk(620, 0.25); }
}
function terapkanKarakter() {
  if (!lawanSiap || pemain.id === karakter) return;
  lampuPapan.hapus(); lampuLawan.hapus();
  pemain = pengendara[karakter]; lawan = pengendara[idLain(karakter)];
  lampuPapan = lampu[pemain.id]; lampuLawan = lampu[lawan.id];
  pemain.pulih(); lawan.pulih();
  pemain.rig.visible = pemain.akar.visible = true; lampuPapan.tampil(true);
  lawan.akar.visible = lawan.bayangan.visible = false; lampuLawan.tampil(false);
  pasangPapanNama(); terapkanLampu(); terapkanMotif();
}

async function muatPemain() {
  let tinggiPapan = 0.12;
  // huruf menu dipakai juga di motif, jadi ditunggu sebentar
  await Promise.race([document.fonts.load('italic 800 90px "Barlow Condensed"').catch(() => {}), new Promise((ok) => setTimeout(ok, 1500))]);
  const [papanGltf, gltf] = await Promise.all([muat('models/board.glb'), muat(KARAKTER[pemain.id].baju[baju[pemain.id]].file)]);

  if (papanGltf) {
    const papan = papanGltf.scene;
    // Model dari Tripo berdiri tegak: Y = panjang, X = tinggi, Z = lebar
    const u0 = new THREE.Box3().setFromObject(papan).getSize(new THREE.Vector3());
    papan.rotation.z = Math.PI / 2;
    papan.scale.set(UKURAN_PAPAN.tinggi / u0.x, UKURAN_PAPAN.panjang / u0.y, UKURAN_PAPAN.lebar / u0.z);
    papan.updateMatrixWorld(true);
    const kp = new THREE.Box3().setFromObject(papan);
    const c = kp.getCenter(new THREE.Vector3());
    papan.position.set(-c.x, -kp.min.y, -c.z);
    papan.updateMatrixWorld(true);
    // Tinggi dek di tengah (ujung papan melengkung lebih tinggi), untuk pijakan kaki
    tinggiPapan = 0;
    const titik = new THREE.Vector3(), daftar = [];
    papan.traverse((o) => { if (o.isMesh) daftar.push(o); });
    for (const o of daftar) {
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        titik.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (Math.abs(titik.x) < 0.3 && Math.abs(titik.z) < 0.07) tinggiPapan = Math.max(tinggiPapan, titik.y);
      }
      o.material = bahanToon(o.material, { cahayaTepi: 0.15 });
      o.castShadow = true;
      tambahGarisTepi(o, { tebal: 0.0013 });
      pisahDek(o, UKURAN_PAPAN.panjang, UKURAN_PAPAN.lebar);
    }
    pemain.papan.add(papan);
    lawan.papan.add(papan.clone());
    terapkanMotif();
  } else {
    const papan = new THREE.Mesh(new THREE.BoxGeometry(UKURAN_PAPAN.panjang, 0.03, UKURAN_PAPAN.lebar), new THREE.MeshToonMaterial({ color: 0x222233 }));
    papan.position.y = 0.1;
    pemain.papan.add(papan);
    lawan.papan.add(papan.clone());
  }

  if (gltf) {
    const pilihan = baju[pemain.id], model = siapkanKarakter(gltf, tinggiPapan, KARAKTER[pemain.id].baju[pilihan].redup);
    tinggiDek = tinggiPapan;
    lemari[pemain.id][pilihan] = pemain.pasangKarakter(model, gltf.animations, tinggiPapan);
    janjiLawan = muatLawan(model, gltf.animations, tinggiPapan);
  } else {
    const kotak = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.6, 0.5), new THREE.MeshToonMaterial({ color: 0xff7aa8 }));
    kotak.position.y = 0.8 + tinggiPapan;
    pemain.badan.add(kotak);
    lawan.badan.add(kotak.clone()); lawanSiap = true;
  }

  el('loading').classList.add('hilang');
  bukaMenu();
}

// ---------- Asap saat slide ----------
const JUMLAH_ASAP = 48;
const asap = new THREE.InstancedMesh(
  new THREE.IcosahedronGeometry(1, 3),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false }),
  JUMLAH_ASAP
);
asap.frustumCulled = false;
scene.add(asap);
const butir = Array.from({ length: JUMLAH_ASAP }, () => ({ umur: 9, p: new THREE.Vector3(), g: new THREE.Vector3() }));
let asapKe = 0, jedaAsap = 0, debuMendarat = 0;
const mAsap = new THREE.Matrix4();
function perbaruiAsap(dt) {
  jedaAsap -= dt;
  if (tahap === 'main' && ((k.slide > 0.5 && k.v > 6 && jedaAsap <= 0) || debuMendarat > 0)) {
    if (debuMendarat > 0) debuMendarat--;
    jedaAsap = 0.022;
    const b = butir[asapKe++ % JUMLAH_ASAP];
    b.umur = 0;
    b.p.set((Math.random() < 0.5 ? -1 : 1) * 0.26, 0.05, (Math.random() - 0.5) * 0.2);
    pemain.rig.localToWorld(b.p);
    b.g.copy(pemain.arah).multiplyScalar(k.v * 0.25);
    b.g.x += Math.random() - 0.5; b.g.y += 0.5 + Math.random() * 0.6; b.g.z += Math.random() - 0.5;
  }
  butir.forEach((b, i) => {
    b.umur += dt;
    b.p.addScaledVector(b.g, dt);
    b.g.multiplyScalar(Math.exp(-3 * dt));
    const t = b.umur / 0.65;
    const r = t < 1 ? 0.04 + Math.sin(t * Math.PI) * 0.15 : 0;
    mAsap.makeScale(r, r, r).setPosition(b.p);
    asap.setMatrixAt(i, mAsap);
  });
  asap.instanceMatrix.needsUpdate = true;
}

// ---------- Input: keyboard dan sentuh ----------
const tekan = { kiri: false, kanan: false, menunduk: false, slide: false };
const TOMBOL = {
  ArrowLeft: 'kiri', KeyA: 'kiri', ArrowRight: 'kanan', KeyD: 'kanan',
  ArrowUp: 'menunduk', KeyW: 'menunduk', Space: 'slide',
};
const lepasSemua = () => { for (const t in tekan) tekan[t] = false; };

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' && !el('bantuan').classList.contains('sembunyi')) { tampil('bantuan', false); return; }
  if (obrolanBuka && e.code === 'Escape' && el('bantuan').classList.contains('sembunyi')) { tutupChat(); return; }
  if (tahap === 'siap' && !obrolanBuka && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); pilihJalur(jalurTujuan + (e.code === 'ArrowRight' ? 1 : -1)); return; }
  if (TOMBOL[e.code]) {
    if (tahap === 'siap' || tahap === 'hasil' || jeda) return;   // biarkan tombol menu bekerja
    e.preventDefault();
    tekan[TOMBOL[e.code]] = true;
    return;
  }
  if (e.repeat) return;
  switch (e.code) {
    case 'Enter': if ((tahap === 'siap' || tahap === 'hasil') && (e.target.tagName !== 'BUTTON' || e.target.dataset.jalur == jalurTujuan) && el('bantuan').classList.contains('sembunyi')) { e.preventDefault(); if (tahap === 'hasil') mulaiMain(); else if (obrolanBuka) berangkat(); else mulaiDariMenu(); } break;
    case 'KeyE': lompat(); break;
    case 'KeyR': mulaiUlang(); break;
    case 'KeyC': gantiRekam(); break;
    case 'KeyP': case 'Escape': gantiJeda(); break;
    case 'KeyM': gantiSuara(); break;
    case 'KeyN': gantiMusik(); break;
    case 'KeyH': document.body.classList.toggle('tanpa-teks'); break;
  }
});
addEventListener('keyup', (e) => { if (TOMBOL[e.code]) tekan[TOMBOL[e.code]] = false; });
addEventListener('blur', lepasSemua);
document.addEventListener('visibilitychange', () => { if (document.hidden && !jeda) gantiJeda(); suara.tidur(document.hidden); });

document.querySelectorAll('[data-tekan]').forEach((b) => {
  const n = b.dataset.tekan, lepas = () => { b.classList.remove('ditekan'); if (n in tekan) tekan[n] = false; };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('ditekan'); if (n === 'lompat') { lompat(); return; } b.setPointerCapture(e.pointerId); tekan[n] = true; });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) b.addEventListener(ev, lepas);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
});
// Kemudi: jempol boleh digeser dari kiri ke kanan tanpa diangkat
{
  const p = el('kemudi'); let jari = null;
  const arah = (x) => { const r = p.getBoundingClientRect(), kiri = x < r.left + r.width / 2; tekan.kiri = kiri; tekan.kanan = !kiri; p.dataset.arah = kiri ? 'kiri' : 'kanan'; };
  p.addEventListener('pointerdown', (e) => { e.preventDefault(); jari = e.pointerId; p.setPointerCapture(jari); arah(e.clientX); });
  p.addEventListener('pointermove', (e) => { if (e.pointerId === jari) arah(e.clientX); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(ev, (e) => { if (e.pointerId === jari) { jari = null; tekan.kiri = tekan.kanan = false; p.dataset.arah = ''; } });
  p.addEventListener('contextmenu', (e) => e.preventDefault());
}
// HP: layar penuh, layar tidak mati sendiri, dan getar saat jatuh
let kunciLayar = null;
function layarPenuh() {
  if (!HP) return;
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  navigator.wakeLock?.request('screen').then((k2) => { kunciLayar = k2; }).catch(() => {});
}
const getar = (pola) => { if (HP) navigator.vibrate?.(pola); };
// browser baru mengizinkan suara setelah sentuhan atau tombol pertama
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => suara.mulai(), { once: true });
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); alert('The graphics memory ran out. The game will reload.'); location.reload(); });
const klik = (id, f) => el(id).addEventListener('click', (e) => { e.currentTarget.blur(); f(); });
klik('btn-mulai', () => mulaiDariMenu());
klik('btn-lanjut', () => gantiJeda());
klik('btn-ulang', () => mulaiUlang());
klik('btn-jeda', () => gantiJeda());
klik('btn-lagi', () => mulaiMain());
for (const id of ['btn-menu', 'btn-menu2']) klik(id, () => bukaMenu());

// ---------- Menu ----------
const formatWaktu = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const angka = (n) => Math.round(n).toLocaleString('en-US');
const angka1 = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
function teksRekor(nomor = nomorJalur) {
  const r = rekor[mode][JALUR[nomor].id];
  return r ? `Best: ${mode === 'race' ? formatWaktu(r) : `${angka(r)} pts`}` : 'No record yet';
}
let jalurTujuan = nomorJalur, pewaktuJalur = 0;        // kartu berpindah dulu, lalu dunianya dibangun
function perbaruiMenu() {
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  document.querySelectorAll('[data-jalur]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.jalur === jalurTujuan));
  document.querySelectorAll('[data-karakter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.karakter === karakter));
  el('tanda-lawan').title = namaLawan();
  document.documentElement.style.setProperty('--aksen', JALUR[jalurTujuan].aksen);
  el('nama-lawan').textContent = namaLawan();
  el('ket-peta').innerHTML = document.querySelector(`[data-jalur="${jalurTujuan}"]`)?.dataset.ket ?? '';
  perbaruiBaju();
  el('ket-mode').textContent = mode === 'race'
    ? 'First to the finish line at the bottom wins.'
    : 'Ride as far as you can. One fall ends the run.';
  el('rekor').textContent = teksRekor(jalurTujuan);
}
function pilihJalur(i) {
  jalurTujuan = (i + JALUR.length) % JALUR.length; perbaruiMenu();
  clearTimeout(pewaktuJalur); pewaktuJalur = setTimeout(terapkanJalur, 320);
}
function terapkanJalur() {
  clearTimeout(pewaktuJalur);
  if (jalurTujuan === nomorJalur) return;
  bangunJalur(jalurTujuan); simpananLokal.tulis('skySkateJalur', jalurTujuan);
  if (tahap === 'siap') { mulaiPamer(); kedip(); }
}
function kedip() { const t = el('tirai'); t.classList.remove('buka'); void t.offsetWidth; t.classList.add('buka'); }
JALUR.forEach((j, i) => {
  const b = document.createElement('button'), T = buatLintasan(j), n = SEBELUM + j.lintas.panjang;
  b.dataset.jalur = i; b.type = 'button';
  b.dataset.ket = `${j.ket}<br>${angka1(j.lintas.panjang / 1000)} km, ${Math.round(T.y[SEBELUM] - T.y[n])} m drop, ${T.tajam.length} sharp turns`;
  b.innerHTML = `<img src="gambar/${j.id}.jpg" alt="" draggable="false"><b>${j.nama}</b>`;
  b.addEventListener('click', () => pilihJalur(i));
  el('daftar-jalur').append(b);
});
for (const id in KARAKTER) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.karakter = id;
  b.innerHTML = `<img src="gambar/${id}.jpg" alt="" draggable="false"><span>${KARAKTER[id].nama}</span>`;
  b.addEventListener('click', () => pilihKarakter(id));
  el('daftar-karakter').append(b);
}

// ---------- Rak toko: papan, lampu, dan baju ----------
let rak = 'peta', dekatSampai = 0;                       // layar kecil hanya menampilkan satu rak; kamera mendekat ke papan sampai waktu ini
const layarKecil = matchMedia('(max-width: 900px), (max-height: 560px)');
function bukaRak(r) {
  rak = r; el('mulai').dataset.rak = r;
  document.querySelectorAll('[data-buka]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.buka === r));
  if (r === 'baju') perbaruiBaju();
}
document.querySelectorAll('[data-buka]').forEach((b) => b.addEventListener('click', () => { bukaRak(b.dataset.buka); suara.ketuk(500, 0.2); }));
bukaRak('peta');
function perbaruiBaju() {
  const d = KARAKTER[karakter];
  el('nama-baju').textContent = memuatBaju === `${karakter}/${baju[karakter]}` ? 'Loading...' : d.baju[baju[karakter]].nama;
  el('daftar-baju').replaceChildren(...Object.entries(d.baju).map(([b, v]) => {
    const t = document.createElement('button'); t.type = 'button'; t.setAttribute('aria-pressed', b === baju[karakter]);
    t.innerHTML = `<img src="gambar/baju-${karakter}-${b}.jpg" alt="" draggable="false">`; t.title = v.nama; t.setAttribute('aria-label', v.nama);
    t.addEventListener('click', () => pilihBaju(karakter, b)); return t;
  }));
  const d2 = el('daftar-baju'), aktif = d2.querySelector('[aria-pressed="true"]');
  if (aktif) d2.scrollLeft = aktif.offsetLeft - (d2.clientWidth - aktif.offsetWidth) / 2;   // kartu terpilih selalu terlihat
}
function perbaruiAtur() {
  document.querySelectorAll('[data-lampu]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lampu === pilihanLampu));
  document.querySelectorAll('[data-motif]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.motif === motif));
  el('nama-lampu').textContent = LAMPU[pilihanLampu]?.nama ?? 'Map default';
  el('nama-motif').textContent = MOTIF[motif]?.nama ?? 'Original';
}
function pilihLampu(id) { pilihanLampu = id; simpananLokal.tulis('skySkateLampu', id); terapkanLampu(); perbaruiAtur(); suara.ketuk(560, 0.25); dekatSampai = waktu + 3; }
function pilihMotif(id) {
  motif = id; simpananLokal.tulis('skySkateMotif', id); terapkanMotif(); perbaruiAtur(); suara.ketuk(620, 0.25); dekatSampai = waktu + 3;
  if (tahap === 'siap' && !k.udara) { tekanLompat(k); setTimeout(() => { if (tahap === 'siap' && k.udara) tekanLompat(k); }, 130); }   // kickflip, supaya sisi bawah papan terlihat
}
for (const id of ['map', ...Object.keys(LAMPU)]) {
  const b = document.createElement('button'), n = LAMPU[id]?.nama ?? 'Map default';
  b.type = 'button'; b.dataset.lampu = id; b.title = n; b.setAttribute('aria-label', n);
  b.innerHTML = '<i></i>'; b.firstChild.style.background = LAMPU[id]?.css ?? 'linear-gradient(100deg,#ff8fc4 24%,#ffc21a 26% 49%,#7a35ff 51% 74%,#22dfff 76%)';
  b.addEventListener('click', () => pilihLampu(id)); el('daftar-lampu').append(b);
}
// papan digantung tegak: gambarnya diputar 90 derajat
function dekTegak(g) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = g.height; c.height = g.width;
  x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(g, 0, 0); return c;
}
for (const id of ['asli', ...Object.keys(MOTIF)]) {
  const b = document.createElement('button'), n = MOTIF[id]?.nama ?? 'Original';
  b.type = 'button'; b.dataset.motif = id; b.title = n; b.setAttribute('aria-label', n);
  if (MOTIF[id]) b.append(dekTegak(gambarMotif(id, 420))); else b.innerHTML = '<i></i>';
  b.addEventListener('click', () => pilihMotif(id)); el('daftar-motif').append(b);
}
perbaruiAtur();
klik('btn-suara', () => gantiSuara());
el('btn-suara').classList.toggle('mati', !suara.nyala);
klik('btn-bantuan', () => tampil('bantuan', true));
klik('btn-tutup', () => tampil('bantuan', false));

// Seret layar di menu untuk memutar kamera sendiri
let putarKamera = 0.6, seret = null;
el('mulai').addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { seret = e.clientX; el('mulai').setPointerCapture(e.pointerId); } });
el('mulai').addEventListener('pointermove', (e) => { if (seret !== null) { putarKamera += (e.clientX - seret) * 0.008; seret = e.clientX; } });
for (const ev of ['pointerup', 'pointercancel']) el('mulai').addEventListener(ev, () => { seret = null; });
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
  mode = b.dataset.mode; simpananLokal.tulis('skySkateMode', mode); perbaruiMenu();
}));
const tampil = (id, ya) => el(id).classList.toggle('sembunyi', !ya);

// ---------- Chat dari lawan ----------
const obrolan = buatObrolan({ bunyi: (f) => suara.ketuk(f, 0.18) }), potret = buatPotret(renderer);
let obrolanBuka = false, fotoSekarang = '';
function fotoLawan() {                                    // foto lawan dengan baju yang sedang dipilih
  if (!obrolanBuka || !lawanSiap) return;
  const kunci = `${lawan.id}/${baju[lawan.id]}`; if (kunci === fotoSekarang) return;
  let c = null; papanNama.visible = false;
  try { c = potret(lawan, buatKeadaan(0, 11)); } catch (e) { console.warn('Foto lawan gagal', e); }
  papanNama.visible = true;
  el('chat-orang').replaceChildren(...(c ? [c] : [])); fotoSekarang = c ? kunci : '';
}
function bukaChat() {
  terapkanJalur(); terapkanKarakter(); terapkanBaju();
  const id = idLain(karakter);
  obrolanBuka = true; el('chat').dataset.siapa = id; el('chat-nama').textContent = KARAKTER[id].nama;
  el('chat-foto').src = `gambar/baju-${id}-${baju[id]}.jpg`;
  if (!fotoSekarang.startsWith(`${id}/`)) { el('chat-orang').replaceChildren(); fotoSekarang = ''; }
  tampil('chat', true); el('mulai').inert = true; labelMusik();
  el('btn-berangkat').textContent = 'On my way'; el('btn-berangkat').focus({ preventScroll: true });
  obrolan.buka(id, JALUR[jalurTujuan].id, simpananLokal.baca('skySkateHasil', 'baru'));
  setTimeout(fotoLawan, 60);
}
function tutupChat() {
  if (!obrolanBuka) return;
  obrolanBuka = false; obrolan.tutup(); tampil('chat', false); el('mulai').inert = false;
  if (tahap === 'siap') { aturUkuran(); el('btn-mulai').focus({ preventScroll: true }); }
}
let sedangBerangkat = false;
async function berangkat() {
  if (sedangBerangkat) return;
  sedangBerangkat = true; layarPenuh();
  const jadi = await obrolan.berangkat(); sedangBerangkat = false;
  if (jadi && obrolanBuka) mulaiMain();
}
function mulaiDariMenu() { if (mode === 'race') bukaChat(); else mulaiMain(); }
klik('btn-berangkat', () => berangkat());
klik('btn-pindah', () => { if (sedangBerangkat) return; pilihJalur(jalurTujuan + 1); obrolan.pindah(JALUR[jalurTujuan].id); });
klik('btn-toko', () => tutupChat());
klik('app-toko', () => tutupChat());
klik('app-endless', () => { mode = 'endless'; simpananLokal.tulis('skySkateMode', mode); perbaruiMenu(); mulaiMain(); });
klik('app-musik', () => gantiMusik());
klik('app-atur', () => tampil('bantuan', true));

// karakter meluncur santai sendiri di belakang menu
function mulaiPamer() { k = buatKeadaan(120, 10); k.d = -1; pemain.pulih(); lampuPapan.hapus(); }
function bukaMenu() {
  jeda = false;
  tahap = 'siap';
  mulaiPamer(); lepasSemua(); jalurTujuan = nomorJalur;
  rintangan.mulai(1e9); gambarRintangan.kosongkan();
  lawan.akar.visible = lawan.bayangan.visible = false;
  lampuPapan.hapus(); kameraSiap = false;
  tampil('jeda', false); tampil('hasil', false); tampil('mulai', true);
  tutupChat(); terapkanBaju();
  document.body.classList.remove('bermain');
  perbaruiMenu(); aturUkuran();
}

function mulaiMain() {
  if (tahap === 'memuat') return;
  if (!lawanSiap && (mode === 'race' || pemain.id !== karakter)) {   // karakter kedua masih dimuat: tunggu sebentar
    const t = el(obrolanBuka ? 'btn-berangkat' : 'btn-mulai'), semula = t.textContent; t.textContent = `Loading ${KARAKTER[lawan.id].nama}`;
    janjiLawan.then(() => { lawanSiap = true; t.textContent = semula; if (tahap === 'siap') mulaiMain(); });
    return;
  }
  layarPenuh();
  terapkanJalur(); terapkanKarakter(); terapkanBaju();
  suara.mulai();
  jeda = false;
  tahap = 'mulai'; tutupChat();
  tampil('mulai', false); tampil('jeda', false); tampil('hasil', false);
  document.body.classList.add('bermain');
  document.body.dataset.mode = mode;
  lepasSemua();
  const race = mode === 'race';
  k = buatKeadaan(0, race ? 0 : 10); k.d = race ? -1 : -2;
  kLawan = buatKeadaan(0, 0); kLawan.d = 1;
  pemain.pulih(); lawan.pulih();
  lawan.akar.visible = lawan.bayangan.visible = race;
  rintangan.mulai(110); gambarRintangan.kosongkan();
  waktuBalap = skorTrik = combo = sisaCombo = lamaSlide = kebal = kebalLawan = selesaiLawan = 0;
  jumlahFlip = 0; ingatanLawan.tujuan = 0;
  hitungMundur = 3; angkaTerakhir = 0; ronde = 1;
  tahap = race ? 'hitung' : 'main';
  lampuPapan.hapus(); lampuLawan.hapus(); kameraSiap = false;
  aturUkuran();
}
const mulaiUlang = () => { if (tahap !== 'memuat' && tahap !== 'siap') mulaiMain(); };

function gantiJeda() {
  if (tahap !== 'main' && tahap !== 'jatuh' && tahap !== 'hitung') return;
  jeda = !jeda;
  lepasSemua();
  tampil('jeda', jeda);
}
const labelMusik = () => document.querySelectorAll('.btn-musik').forEach((b) => { b.textContent = `Music: ${musik.nyala ? 'On' : 'Off'}`; }) || (document.querySelector('#app-musik em').textContent = `Music ${musik.nyala ? 'on' : 'off'}`);
function gantiMusik() { suara.mulai(); musik.gantiNyala(); labelMusik(); pesan(musik.nyala ? 'Music on' : 'Music off', 900); }
document.querySelectorAll('.btn-musik').forEach((b) => b.addEventListener('click', () => { b.blur(); gantiMusik(); }));
labelMusik();
function gantiSuara() {
  suara.mulai();
  const nyala = suara.gantiNyala(); el('btn-suara').classList.toggle('mati', !nyala);
  pesan(nyala ? 'Sound on' : 'Sound off', 900);
}
function lompat() { if (tahap === 'main' && !jeda) tekanLompat(k); }

let pewaktuPesan = 0;
function pesan(teks, lama = 1300) {
  el('pesan').textContent = teks;
  el('pesan').classList.add('tampil');
  clearTimeout(pewaktuPesan);
  pewaktuPesan = setTimeout(() => el('pesan').classList.remove('tampil'), lama);
}

// ---------- Skor dan combo ----------
function tambahSkor(nama, nilai) {
  combo = Math.min(5, combo + 1);
  sisaCombo = 4;
  skorTrik += nilai * combo;
  suara.ketuk(520 + combo * 110, 0.22);
  const p = document.createElement('div');
  p.textContent = `${nama} +${nilai * combo}`;
  el('trik').prepend(p);
  while (el('trik').children.length > 4) el('trik').lastChild.remove();
  setTimeout(() => p.remove(), 2200);
}
const putusCombo = () => { combo = 0; sisaCombo = 0; };
const skorTotal = () => skorTrik + (mode === 'endless' ? Math.floor(k.jarak) : 0);

function bacaTrik(dt) {
  if (k.acara === 'lompat') {
    suara.ketuk(420, 0.5);
    sisiKamera = k.d > 0.6 ? -1 : k.d < -0.6 ? 1 : -sisiKamera;    // kamera bergeser ke tengah jalan, bukan ke luar
  }
  if (k.acara === 'flip') { suara.ketuk(700, 0.3); jumlahFlip++; }
  if (k.acara === 'mendarat') {
    suara.ketuk(210, 0.6); pemain.serap = 1;
    if (jumlahFlip && !k.jatuh) tambahSkor(['', 'Kickflip', 'Double kickflip', 'Triple kickflip'][Math.min(3, jumlahFlip)], [0, 200, 500, 900][Math.min(3, jumlahFlip)]);
    jumlahFlip = 0; goyangKamera = Math.max(goyangKamera, 0.35); debuMendarat = 10;
  }
  k.acara = '';
  if (k.slide > 0.5 && k.v > 9 && !k.udara) lamaSlide += dt;
  else { if (lamaSlide > 0.35) tambahSkor('Slide', Math.min(300, Math.round(lamaSlide * 10) * 10)); lamaSlide = 0; }
  if (sisaCombo > 0 && (sisaCombo -= dt) <= 0) putusCombo();
}

const NAMA_LOMPATI = { batu: ['Rock jump', 100], cone: ['Cone jump', 60], mobil: ['Car jump', 500] };
function bacaRintangan(sLama) {
  for (const { aksi, r } of rintangan.periksa(k, sLama, 'pemain', kebal > 0)) {
    if (aksi === 'lompati' && r.grup && r.grup === grupTerakhir) continue;   // satu kelompok dihitung sekali
    if (aksi === 'lompati') grupTerakhir = r.grup;
    if (aksi === 'nyaris') tambahSkor('Near miss!', 75);
    else if (aksi === 'lompati') tambahSkor(...NAMA_LOMPATI[r.jenis]);
    else if (r.jenis === 'cone') {                    // cone hanya mengurangi kecepatan
      k.v = Math.max(5, k.v * 0.68); suara.ketuk(150, 0.9); goyangKamera = 0.45; getar(35); pesan('Hit a cone!', 700);
    } else {
      if (r.jenis === 'mobil') k.v = Math.min(k.v, MOBIL.laju * 0.7);
      jatuhkan('jalan', r.jenis === 'mobil' ? 'Hit a car!' : 'Tripped on a rock!');
      return;
    }
  }
}

function jatuhkan(jenis, teks) {
  tahap = 'jatuh';
  suara.jatuh(); if (jenis === 'jalan') suara.ketuk(110, 1);
  pemain.mulaiJatuh(jenis, k);
  goyangKamera = 1; getar([60, 40, 90]);
  putusCombo(); lamaSlide = 0; jumlahFlip = 0;
  lampuPapan.hapus();
  pesan(teks, 1500);
}

function bangkit() {
  const tepi = Math.abs(k.d) > jalan.setengahLebar - 0.4, jarak = k.jarak;
  const baru = buatKeadaan(k.s - (tepi ? 8 : 0), 9);
  baru.d = tepi ? -2 : clamp(k.d, -2.5, 2.5); baru.jarak = jarak;
  k = baru; pemain.pulih(); pemain.rig.rotation.set(0, 0, 0);
  kebal = 2.2; tahap = 'main'; kameraSiap = false;
}

// Endless: sampai di bawah, layar memudar sebentar lalu mulai lagi dari puncak. Skor dan kecepatan lanjut.
function keAwal() {
  k.s -= jalan.panjang; ronde++;
  rintangan.mulai(70); gambarRintangan.kosongkan();
  kebal = Math.max(kebal, 1.2); lampuPapan.hapus(); kameraSiap = false;
  kedip();
  pesan(`Run ${ronde}`, 1500);
}

// ---------- Lawan ----------
function gerakLawan(dt) {
  const l = kLawan, beda = l.s - k.s;
  kebalLawan = Math.max(0, kebalLawan - dt);
  if (l.jatuh) { const s = l.s; kLawan = buatKeadaan(s - 6, 8); kebalLawan = 2; lampuLawan.hapus(); return; }
  const o = pikirBot(l, rintangan.daftar, jalan.lengkung(l.s + 4), ingatanLawan);
  // kecepatan aman untuk tikungan di depan: berhenti menunduk, dan slide kalau terlalu kencang
  let tajam = 0; for (const d of [0, 8, 16, 26, 38]) tajam = Math.max(tajam, Math.abs(jalan.lengkung(l.s + d)));
  const vAman = Math.sqrt(8 / (tajam * 0.55 + 0.0005));
  if (o.lompat) tekanLompat(l);
  // menunggu kalau terlalu jauh di depan, mengejar kalau tertinggal
  l.laju = clamp(1 - beda * 0.0012, 0.94, 1.07);
  const sLama = l.s;
  langkah(l, { belok: o.belok, menunduk: o.aman && beda < 16 && l.v < vAman, slide: l.v > vAman * 1.12 }, jalan, dt);
  if (l.s > jalan.panjang) l.v = Math.min(l.v, Math.max(0, (jalan.akhir - 66 - l.s) * 0.35));
  if (l.acara === 'mendarat') lawan.serap = 1;
  l.acara = '';
  for (const { aksi, r } of rintangan.periksa(l, sLama, 'bot', kebalLawan > 0)) {
    if (aksi !== 'tabrak') continue;
    if (r.jenis === 'cone') l.v = Math.max(5, l.v * 0.68); else { l.v = 4; kebalLawan = 2; }
  }
  if (!selesaiLawan && l.s >= jalan.panjang) selesaiLawan = waktuBalap;
  // tidak saling menembus
  if (tahap === 'main' && Math.abs(l.s - k.s) < 0.9 && Math.abs(l.d - k.d) < 0.75) {
    const dorong = (Math.sign(l.d - k.d) || 1) * 2.4 * dt;
    l.d = clamp(l.d + dorong, -3.6, 3.6); k.d = clamp(k.d - dorong, -3.8, 3.8);
  }
}

function tampilkanHasil() {
  tahap = 'hasil';
  lepasSemua(); putusCombo();
  const id = JALUR[nomorJalur].id;
  let judul, baris, baru;
  if (mode === 'race') {
    const menang = !selesaiLawan;
    judul = menang ? 'YOU WIN!' : 'YOU LOSE'; simpananLokal.tulis('skySkateHasil', menang ? 'menang' : 'kalah');
    baru = !rekor.race[id] || waktuBalap < rekor.race[id];
    if (baru) rekor.race[id] = waktuBalap;
    const selisih = menang ? (k.s - kLawan.s) / Math.max(8, kLawan.v) : waktuBalap - selesaiLawan;
    baris = [['Time', formatWaktu(waktuBalap)], [menang ? `Ahead of ${namaLawan()}` : `Behind ${namaLawan()}`, `${selisih.toFixed(2)} s`], ['Trick score', angka(skorTrik)]];
  } else {
    const total = skorTotal();
    judul = 'RUN OVER';
    baru = total > (rekor.endless[id] || 0);
    if (baru) rekor.endless[id] = total;
    baris = [['Score', angka(total)], ['Distance', `${angka(k.jarak)} m`], ['Trick score', angka(skorTrik)]];
  }
  simpananLokal.tulis('skySkateRekor', rekor);
  el('hasil-judul').textContent = judul;
  el('hasil-rekor').textContent = baru ? 'New record!' : teksRekor();
  el('hasil-isi').replaceChildren(...baris.flatMap(([a, b]) => {
    const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d];
  }));
  tampil('hasil', true);
  document.body.classList.remove('bermain');
  kameraSiap = false; aturUkuran();
}

// ---------- Rekam klip (C) ----------
let perekam = null;
function gantiRekam() {
  if (perekam) { perekam.stop(); return; }
  if (!renderer.domElement.captureStream || !window.MediaRecorder) { pesan('This browser can\'t record clips'); return; }
  const aliran = renderer.domElement.captureStream(60);
  suara.jalurRekam().forEach((t) => aliran.addTrack(t));
  const jenis = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find((j) => MediaRecorder.isTypeSupported(j));
  const potongan = [];
  try {
    perekam = new MediaRecorder(aliran, { mimeType: jenis, videoBitsPerSecond: 12e6 });
  } catch { pesan('This browser can\'t record clips'); return; }
  const aktif = perekam;
  const batas = setTimeout(() => { if (aktif.state !== 'inactive') aktif.stop(); }, 60000); // paling lama 1 menit
  aktif.ondataavailable = (e) => { if (e.data.size) potongan.push(e.data); };
  aktif.onstop = () => {
    clearTimeout(batas);
    perekam = null;
    el('rekam').classList.add('sembunyi');
    aliran.getVideoTracks().forEach((t) => t.stop());
    const url = URL.createObjectURL(new Blob(potongan, { type: aktif.mimeType }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `sky-skate-clip.${aktif.mimeType.includes('mp4') ? 'mp4' : 'webm'}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    pesan('Clip saved to your Downloads folder', 2200);
  };
  aktif.start(500);
  el('rekam').classList.remove('sembunyi');
}

// ---------- Satu langkah permainan ----------
let angkaTerakhir = 0;
function perbaruiAturan(dt) {
  if (tahap === 'hitung') {
    const n = Math.ceil(hitungMundur);
    if (n !== angkaTerakhir) { angkaTerakhir = n; pesan(String(n), 900); suara.ketuk(440, 0.5); }
    if ((hitungMundur -= dt) <= 0) { tahap = 'main'; k.v = 9; kLawan.v = 9; pesan('GO!', 900); suara.ketuk(880, 0.6); }
    return;
  }
  if (tahap === 'siap') {
    const o = pikirBot(k, [], jalan.lengkung(k.s + 4), ingatanPemain);
    langkah(k, { belok: o.belok, menunduk: false, slide: false }, jalan, dt);
    k.d = halus(k.d, 0, 0.8, dt); k.v = Math.min(k.v, 10.5); k.acara = ''; k.jatuh = false;
    if (k.s > jalan.panjang - 60) { mulaiPamer(); kedip(); }
    return;
  }
  const race = mode === 'race';
  const sulit = race ? 0.4 : Math.min(1, 0.15 + k.jarak / 3500);
  if (tahap !== 'hasil') rintangan.isi(k.s + 280, sulit, jalan.panjang - 45, (s) => Math.abs(jalan.lengkung(s)) > 0.017 || Math.abs(jalan.lengkung(s - 12)) > 0.017);
  rintangan.maju(dt);
  rintangan.buang(Math.min(k.s, race ? kLawan.s : Infinity) - 30);
  if (tahap !== 'hasil') waktuBalap += dt;
  if (race) gerakLawan(dt);

  if (tahap === 'main') {
    kebal = Math.max(0, kebal - dt);
    if (!race) k.laju = 1 + Math.min(0.25, k.jarak / 24000);
    const sLama = k.s;
    langkah(k, { belok: (tekan.kanan ? 1 : 0) - (tekan.kiri ? 1 : 0), menunduk: tekan.menunduk, slide: tekan.slide }, jalan, dt);
    bacaTrik(dt);
    if (k.jatuh) jatuhkan('jalan', 'Off the road!');
    else bacaRintangan(sLama);
    if (tahap === 'main' && k.s >= jalan.panjang) { if (race) tampilkanHasil(); else keAwal(); }
  } else if (tahap === 'jatuh') {
    k.v *= Math.exp(-2.6 * dt); k.s += k.v * dt;
    k.d = clamp(k.d + Math.sin(k.arah) * k.v * dt, -jalan.setengahLebar - 0.3, jalan.setengahLebar + 0.3);
    if (pemain.waktuJatuh > (race ? 1.7 : 2.1)) { if (race) bangkit(); else tampilkanHasil(); }
  } else if (tahap === 'hasil' && race) {
    // setelah finis, pemain meluncur santai sendiri
    const o = pikirBot(k, [], jalan.lengkung(k.s + 4), ingatanPemain);
    langkah(k, { belok: o.belok, menunduk: false, slide: false }, jalan, dt);
    k.v = Math.min(k.v, Math.max(0, (jalan.akhir - 60 - k.s) * 0.35));     // berhenti sebelum ujung jalan
    k.acara = '';
  }
}

// ---------- Kamera ----------
const arahKamera = new THREE.Vector3(), atasKamera = new THREE.Vector3(), lihatKamera = new THREE.Vector3(), mundur = new THREE.Vector3();
let kameraSiap = false, geserKamera = 0, tinggiKamera = 1.75, goyangKamera = 0;
let lompatKamera = 0, sisiKamera = 1, miringKamera = 0;
let dekatKamera = 0;
function perbaruiKamera(f, dt) {
  const cepat = clamp((k.v - 10) / 17, 0, 1.25), p = pemain.akar.position;
  let fovTuju = 62 + 17 * cepat, miringTuju = 0;
  lompatKamera = halus(lompatKamera, k.udara && tahap === 'main' && k.vy > -4.5 ? 1 : 0, k.udara && k.vy > -4.5 ? 6.5 : 7.5, dt);
  lapisAkhir.uniforms.kabur.value = halus(lapisAkhir.uniforms.kabur.value, tahap === 'main' ? 0.25 * Math.min(1, k.v / 12) + 0.75 * cepat : 0, 5, dt);
  if (tahap === 'siap' || (tahap === 'hasil' && mode === 'race')) {
    // kamera mengitari karakter 360 derajat, naik-turun pelan, selalu di dalam lebar jalan (tidak tertutup pagar)
    const siap = tahap === 'siap';
    if (seret === null) putarKamera += dt * 0.3;
    const a = putarKamera, lerp = THREE.MathUtils.lerp;
    dekatKamera = halus(dekatKamera, siap && (waktu < dekatSampai || (rak === 'papan' && layarKecil.matches)) ? 1 : 0, 4, dt);
    const D = dekatKamera, r = lerp((siap ? 3.9 : 3.2) + 0.35 * Math.sin(a * 0.5), 2.1, D);
    if (!kameraSiap) { arahKamera.copy(f.maju); kameraSiap = true; }
    arahKamera.lerp(f.maju, 1 - Math.exp(-dt * 2)).normalize();
    mundur.crossVectors(arahKamera, f.atas).normalize();
    camera.position.copy(p).addScaledVector(arahKamera, Math.cos(a) * r).addScaledVector(mundur, clamp(Math.sin(a) * r, -3.4 - k.d, 3.4 - k.d)).addScaledVector(f.atas, lerp(1.15, 0.75, D) + lerp(0.5, 0.3, D) * Math.sin(a * 0.7 + 1));
    lihatKamera.copy(p).addScaledVector(f.atas, lerp(0.92, 0.3, D));
    fovTuju = 48;
  } else if (pemain.jatuh) {
    if (pemain.jatuh === 'jalan') camera.position.addScaledVector(arahKamera, k.v * dt);
    else camera.position.addScaledVector(arahKamera, k.v * Math.exp(-pemain.waktuJatuh * 3) * dt);
    lihatKamera.lerp(p, 1 - Math.exp(-dt * 6));
  } else {
    if (!kameraSiap) { arahKamera.copy(pemain.arah); atasKamera.copy(f.atas); geserKamera = k.d; kameraSiap = true; }
    arahKamera.lerp(f.maju.clone().lerp(pemain.arah, 0.55).normalize(), 1 - Math.exp(-dt * 7)).normalize();
    atasKamera.lerp(f.atas, 1 - Math.exp(-dt * 7)).normalize();
    geserKamera = halus(geserKamera, k.d, 9, dt);
    // Lompat: kamera tetap rendah di dekat aspal, mendongak, bergeser ke samping, dan miring
    // Di turunan kamera mundur mendatar, jadi melihat ke bawah lereng dan turunannya terasa
    mundur.copy(arahKamera); mundur.y *= mundur.y < 0 ? 0.3 : 1; mundur.normalize();
    const L = lompatKamera, l = L * L * (3 - 2 * L);
    tinggiKamera = halus(tinggiKamera, 1.8 - 0.4 * k.menunduk - 0.25 * k.slide, 4, dt);
    camera.position.copy(f.pos).addScaledVector(f.samping, geserKamera + sisiKamera * 1.1 * l)
      .addScaledVector(mundur, -(3.9 - 0.4 * cepat - 0.75 * l)).addScaledVector(atasKamera, THREE.MathUtils.lerp(tinggiKamera, 0.62, l));
    lihatKamera.copy(f.pos).addScaledVector(f.samping, geserKamera - sisiKamera * 0.35 * l)
      .addScaledVector(arahKamera, THREE.MathUtils.lerp(5, 2.2, l)).addScaledVector(atasKamera, THREE.MathUtils.lerp(0.75, 1.0, l) + k.y * 0.5);
    fovTuju += 3 * l;
    miringTuju = sisiKamera * 0.15 * l - k.belok * 0.045 * cepat - k.sisiSlide * k.slide * 0.05;
  }
  if ((goyangKamera *= Math.exp(-6 * dt)) > 0.01) {
    camera.position.y += Math.sin(waktu * 71) * goyangKamera * 0.09;
    camera.position.addScaledVector(f.samping, Math.sin(waktu * 57) * goyangKamera * 0.07);
  }
  camera.lookAt(lihatKamera);
  miringKamera = halus(miringKamera, miringTuju, 7, dt);
  camera.rotateZ(miringKamera);
  const fov = halus(camera.fov, fovTuju, fovTuju < 50 ? 8 : 3, dt);
  if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------- Tulisan di layar ----------
const terakhir = {};
const tulis = (id, t) => { if (terakhir[id] !== t) el(id).textContent = terakhir[id] = t; };
function perbaruiHud() {
  tulis('kecepatan', `${Math.round(tahap === 'hitung' ? 0 : k.v * 3.6)} km/h`);
  tulis('skor', angka(skorTotal()));
  tulis('combo', combo > 1 ? `x${combo}` : '');
  if (mode === 'race') {
    tulis('posisi', k.s >= kLawan.s ? '1' : '2');
    tulis('jarak', formatWaktu(waktuBalap));
    const p = (s) => `${clamp(s / jalan.panjang, 0, 1) * 100}%`;
    el('tanda-pemain').style.left = p(k.s); el('tanda-lawan').style.left = p(kLawan.s);
  } else tulis('jarak', `${angka(k.jarak)} m`);
}

// ---------- Loop utama ----------
// Slow motion sebentar di puncak lompatan
let lajuWaktu = 1;
function satuFrame(nyata) {
  const puncak = tahap === 'main' && k.udara && k.vy < 3 && k.vy > -2.2;
  lajuWaktu = halus(lajuWaktu, puncak ? 0.32 : 1, puncak ? 13 : 8, nyata);
  const dt = nyata * lajuWaktu;
  waktu += dt;
  perbaruiAturan(dt);
  const f = jalan.diJarak(k.s), tebal = kualitas === 'tinggi' ? 0.3 : 0.55;
  pemain.tempatkan(k, f, dt, tebal);
  pemain.akar.visible = !(kebal > 0 && tahap === 'main' && Math.sin(waktu * 28) > 0.35);
  pemain.animasi(k, waktu, dt);
  if (lawan.akar.visible = mode === 'race' && tahap !== 'siap') {
    const dekat = Math.abs(kLawan.s - k.s) < 130;
    lawan.tempatkan(kLawan, jalan.diJarak(kLawan.s), dt, 0.55);
    if (dekat) lawan.animasi(kLawan, waktu + 1.7, dt);
    lawan.rig.visible = !(kebalLawan > 0 && Math.sin(waktu * 28) > 0.35);
    papanNama.visible = kLawan.s - k.s > 5;
  }
  gambarRintangan.perbarui(rintangan.daftar, jalan, k.s, waktu);
  perbaruiKamera(f, nyata);
  perbaruiAsap(dt);
  perbaruiGaya(f, dt);
}

// ---------- Angin, jejak cahaya, dan garis kecepatan ----------
const lajuDunia = new THREE.Vector3(), lajuLawan = new THREE.Vector3(), titikJejak = new THREE.Vector3(), sisiJejak = new THREE.Vector3();
function perbaruiGaya(f, dt) {
  const laju = tahap === 'hitung' ? 0 : k.v, u = angin.uAngin.value;
  angin.uWaktu.value = waktu;
  angin.uKuat.value = halus(angin.uKuat.value, 0.24 + 0.76 * smoothstep(laju, 3, 26), 3, dt);
  u.copy(pemain.arah).negate().addScaledVector(f.samping, 0.22 * Math.sin(waktu * 0.8) - k.belok * 0.25).normalize();

  const nyala = tahap === 'main' ? 0.25 + 0.75 * smoothstep(k.v, 12, 24) : tahap === 'siap' ? 0.7 : 0;
  if (tahap === 'main' || tahap === 'siap') {
    titikJejak.set(-0.42, 0.07, 0); pemain.papan.localToWorld(titikJejak);
    sisiJejak.set(0, 0, 1).transformDirection(pemain.rig.matrixWorld);
    lampuPapan.jejak(titikJejak, sisiJejak, nyala);
  }
  lajuDunia.copy(pemain.arah).multiplyScalar(laju);
  lampuPapan.waktu(waktu);
  lampuPapan.pendar(pemain.bayangan, f.atas, pemain.jatuh ? 0 : (0.4 + 0.45 * nyala) * (1 - 0.6 * Math.min(1, k.y)));
  lampuPapan.serpih(titikJejak, lajuDunia, nyala, dt, renderer.domElement.height * 0.8);
  // lampu papan lawan
  const adaLawan = lawan.akar.visible && Math.abs(kLawan.s - k.s) < 130;
  lampuLawan.tampil(adaLawan);
  if (adaLawan) {
    const nyalaLawan = tahap === 'hitung' ? 0 : 0.25 + 0.75 * smoothstep(kLawan.v, 12, 24), fl = jalan.diJarak(kLawan.s);
    titikJejak.set(-0.42, 0.07, 0); lawan.papan.localToWorld(titikJejak);
    sisiJejak.set(0, 0, 1).transformDirection(lawan.rig.matrixWorld);
    lajuLawan.copy(lawan.arah).multiplyScalar(kLawan.v);
    lampuLawan.waktu(waktu + 3.1);
    if (nyalaLawan) lampuLawan.jejak(titikJejak, sisiJejak, nyalaLawan);
    lampuLawan.pendar(lawan.bayangan, fl.atas, (0.4 + 0.45 * nyalaLawan) * (1 - 0.6 * Math.min(1, kLawan.y)));
    lampuLawan.serpih(titikJejak, lajuLawan, nyalaLawan, dt, renderer.domElement.height * 0.8);
  }
  garisAngin(k.v, tahap === 'main' ? smoothstep(k.v, 19, 27) : 0, dt);
  dunia.perbarui(camera, pemain.akar.position, waktu, dt, lajuDunia, kualitas !== 'tinggi');
}

// ---------- Kualitas gambar ----------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(innerWidth, innerHeight) }));
composer.addPass(new RenderPass(scene, camera));
const oklusi = new PassOklusi(camera);
composer.addPass(oklusi);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.6, 1.0);   // hanya yang lebih terang dari putih
composer.addPass(bloom);
composer.addPass(lapisAkhir);

let skalaLayar = 1, hitungFrame = 0, waktuUkur = 0, fpsSebelum = 0, berhentiMencoba = false;
// Menu: karakter dipaskan di tengah jendela toko, dan dinding toko dilubangi seukuran jendela itu
function aturJendela() {
  const r = el('jendela').getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (tahap !== 'siap' || !r.width) return;
  const z = Math.min((1.3 * r.height) / H, (2.05 * r.width) / H);
  camera.setViewOffset(W * z, H * z, (W * z) / 2 - r.left - r.width / 2, (H * z) / 2 - r.top - r.height / 2, W, H);
  const a = r.left + 5, b = r.top + 5, c = r.right - 5, d = r.bottom - 5;
  el('dinding').style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0Z M${a} ${b}H${c}V${d}H${a}Z")`;
}
new ResizeObserver(() => { aturJendela(); camera.updateProjectionMatrix(); }).observe(el('jendela'));
function aturUkuran() {
  const dpr = Math.max(0.6, Math.min(devicePixelRatio, kualitas === 'tinggi' ? 2 : 1.25) * skalaLayar);
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight);
  if (tahap === 'siap') aturJendela();
  else if (tahap === 'hasil' && innerWidth > 860) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.2, 0, innerWidth, innerHeight);
  else camera.clearViewOffset();
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  cermin.ukuran(innerWidth * dpr, innerHeight * dpr);
  composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight);
}
function terapkanKualitas() {
  const tinggi = kualitas === 'tinggi';
  renderer.shadowMap.enabled = tinggi; mutu.ringan = !tinggi;
  renderer.toneMapping = tinggi ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;   // mode Tinggi: ACES dikerjakan di pasca.js
  dunia.matahari.castShadow = tinggi;
  if (dunia.kelopak) dunia.kelopak.geometry.instanceCount = Math.round(dunia.tema.cuaca.kelopak * (tinggi ? 1 : 0.4));
  cermin.seragam.cerminNyala.value = tinggi ? 1 : 0;
  scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
}
function pakaiKualitas(q) {
  kualitas = q; skalaLayar = 1; hitungFrame = waktuUkur = fpsSebelum = 0; berhentiMencoba = false;
  try { localStorage.setItem('skySkateKualitas', q); } catch { /* abaikan */ }
  terapkanKualitas();
  document.querySelectorAll('.btn-kualitas').forEach((b) => { b.textContent = `Graphics: ${q === 'tinggi' ? 'High' : 'Low'}`; });
  aturUkuran();
}
document.querySelectorAll('.btn-kualitas').forEach((b) => b.addEventListener('click', () => { b.blur(); pakaiKualitas(kualitas === 'tinggi' ? 'rendah' : 'tinggi'); }));

// Kalau game tersendat, resolusi diturunkan sedikit demi sedikit
function jagaKelancaran(dt) {
  if (tahap !== 'main' || jeda || document.hidden) { hitungFrame = waktuUkur = 0; return; }
  hitungFrame++; waktuUkur += dt;
  if (waktuUkur < 2) return;
  const fps = hitungFrame / waktuUkur;
  hitungFrame = waktuUkur = 0;
  if (fpsSebelum) {
    // resolusi baru saja diturunkan: kalau tidak membantu, kembalikan dan berhenti mencoba
    if (fps < fpsSebelum * 1.08) { skalaLayar /= 0.85; berhentiMencoba = true; aturUkuran(); }
    fpsSebelum = 0;
  } else if (fps < 45 && skalaLayar > 0.6 && !berhentiMencoba) {
    fpsSebelum = fps; skalaLayar *= 0.85; aturUkuran();
  }
}

function gambar() {
  renderer.info.reset();
  if (kualitas === 'tinggi') {
    if (jalan) {
      camera.updateMatrixWorld();
      const f = jalan.diJarak(k.s + 7);
      cermin.gambar(renderer, scene, camera, f.pos, f.atas, [jalan.grup, pemain.bayangan, lawan.bayangan, lampuPapan.datar, lampuLawan.datar]);
      lapisAkhir.perbarui(camera, dunia.arah, waktu);
    }
    composer.render();
  } else renderer.render(scene, camera);
}

const jam = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const asli = jam.getDelta(), dt = Math.min(asli, 0.05);
  jagaKelancaran(asli);
  if (!jeda && tahap !== 'memuat') { satuFrame(dt); perbaruiHud(); }
  suara.perbarui(k.v * (0.45 + 0.55 * lajuWaktu), k.slide, jeda || tahap !== 'main', k.udara);
  musik.perbarui(jeda ? 'jeda' : tahap === 'jatuh' ? 'jatuh' : tahap === 'main' || tahap === 'hitung' ? 'main' : 'menu', clamp((k.v - 8) / 18, 0, 1), jeda ? 1 : lajuWaktu);
  if (!obrolanBuka) gambar();                             // dunia 3D tertutup layar chat, tidak perlu digambar
});
addEventListener('resize', aturUkuran);

bangunJalur(nomorJalur);
pakaiKualitas(kualitas);
muatPemain();

// Untuk mengecek dari Console browser: skySkate()
window.skySkateMusik = musik;
window.skySkate = () => ({ tahap, mode, karakter: pemain.id, k, kLawan, rintangan: rintangan.daftar, jalan, waktuBalap, skorTrik, salinan: dunia.peta.jumlah, info: { ...renderer.info.render } });
// Mengukur kecepatan asli (ms per frame), tidak terpengaruh batas fps browser: skySkateUkur()
window.skySkateUkur = (n = 40) => {
  const gl = renderer.getContext(), px = new Uint8Array(4), selesai = () => { renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  gambar(); selesai();
  const a = performance.now(); let cpu = 0;
  for (let i = 0; i < n; i++) { const t = performance.now(); if (!jeda) satuFrame(1 / 60); gambar(); cpu += performance.now() - t; }
  selesai();
  const ms = (performance.now() - a) / n;
  return { ms: +ms.toFixed(1), fps: Math.round(1000 / ms), cpu: +(cpu / n).toFixed(1), ...renderer.info.render, lebar: renderer.domElement.width };
};
