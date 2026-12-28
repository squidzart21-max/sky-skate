// ============================================================
// Pose pengendara. Animasi "cruise" dari Tripo dipakai sebagai dasar,
// lalu kaki dikunci ke papan dan badan diatur sesuai kontrol.
// Arah di ruang "rig": X = depan papan, Y = atas, Z = kanan (arah hadap badan).
// ============================================================
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const Q = () => new THREE.Quaternion();

export function buatPose(rig, badan, model, tinggiPapan) {
  const tulang = {};
  const semua = [];
  model.traverse((o) => {
    if (!o.isBone) return;
    semua.push(o);
    tulang[o.name.replace(/^mixamorig:?/, '')] = o;
  });
  const wajib = ['Hips', 'Spine', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot',
    'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
  if (wajib.some((n) => !tulang[n])) return null;

  const T = tulang;
  rig.updateWorldMatrix(true, true);
  const rigInv = Q(), a = V(), b = V(), c = V(), q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V();
  rig.getWorldQuaternion(rigInv).invert();

  // Catat pose berdiri asli (bind pose)
  const asli = new Map(semua.map((o) => [o, o.quaternion.clone()]));
  const duniaAsli = {};
  for (const n of ['LeftFoot', 'RightFoot', 'Head']) duniaAsli[n] = T[n].getWorldQuaternion(Q()).premultiply(rigInv);
  const diRig = (o, out) => rig.worldToLocal(o.getWorldPosition(out));
  const tinggiPinggul = diRig(T.Hips, V()).y - tinggiPapan;
  const tinggiKaki = diRig(T.LeftFoot, V()).y;
  const panjang = (p, q) => p.getWorldPosition(V()).distanceTo(q.getWorldPosition(V()));
  const paha = panjang(T.LeftUpLeg, T.LeftLeg), betis = panjang(T.LeftLeg, T.LeftFoot);

  const rigQ = Q();

  // Putar tulang di ruang dunia
  function putarDunia(o, dq) {
    o.getWorldQuaternion(q1).premultiply(dq);
    o.parent.getWorldQuaternion(q2).invert();
    o.quaternion.copy(q2.multiply(q1));
    o.updateWorldMatrix(false, true);
  }
  function putarRig(o, sumbu, sudut) {
    v1.copy(sumbu).applyQuaternion(rigQ);
    putarDunia(o, q3.setFromAxisAngle(v1, sudut));
  }
  function setelDunia(o, qRig) {
    o.parent.getWorldQuaternion(q2).invert();
    o.quaternion.copy(q2.multiply(q1.copy(rigQ).multiply(qRig)));
    o.updateWorldMatrix(false, true);
  }
  // Arahkan tulang (menuju anaknya) ke arah tertentu, arah dalam ruang rig
  function arahkan(o, anak, arahRig, bobot) {
    o.getWorldPosition(a); anak.getWorldPosition(b);
    v1.subVectors(b, a).normalize();
    v2.copy(arahRig).normalize().applyQuaternion(rigQ);
    q3.setFromUnitVectors(v1, v2);
    if (bobot < 1) q3.slerp(q1.identity(), 1 - bobot);
    putarDunia(o, q3);
  }

  // IK dua tulang: telapak kaki selalu di atas papan
  const target = V(), lutut = V(), kutub = V(), garis = V();
  function kaki(sisi, x, naik) {
    const p = T[sisi + 'UpLeg'], l = T[sisi + 'Leg'], f = T[sisi + 'Foot'];
    p.quaternion.copy(asli.get(p)); l.quaternion.copy(asli.get(l));
    p.updateWorldMatrix(false, true);
    target.set(x, tinggiKaki + naik, -0.02); rig.localToWorld(target);
    p.getWorldPosition(a);
    garis.subVectors(target, a);
    const jarak = Math.min(garis.length(), (paha + betis) * 0.998);
    garis.normalize();
    // lutut menekuk ke arah hadap badan, sedikit membuka keluar
    kutub.set(x > 0 ? 0.45 : -0.25, 0, 1).applyQuaternion(rigQ);
    kutub.addScaledVector(garis, -kutub.dot(garis)).normalize();
    const cos = THREE.MathUtils.clamp((paha * paha + jarak * jarak - betis * betis) / (2 * paha * jarak), -1, 1);
    lutut.copy(a).addScaledVector(garis, paha * cos).addScaledVector(kutub, paha * Math.sqrt(1 - cos * cos));

    l.getWorldPosition(b);
    q3.setFromUnitVectors(v1.subVectors(b, a).normalize(), v2.subVectors(lutut, a).normalize());
    putarDunia(p, q3);
    l.getWorldPosition(b); f.getWorldPosition(c);
    q3.setFromUnitVectors(v1.subVectors(c, b).normalize(), v2.subVectors(target, b).normalize());
    putarDunia(l, q3);
    setelDunia(f, duniaAsli[sisi + 'Foot']);
  }

  // Mixer tidak menulis ulang tulang yang nilainya tetap, jadi pose animasi
  // disimpan dan dikembalikan sebelum mixer berjalan lagi.
  const simpanan = semua.map((o) => ({ o, q: o.quaternion.clone(), p: o.position.clone() }));
  let adaSimpanan = false;
  function kembalikan() {
    if (!adaSimpanan) return;
    for (const s of simpanan) { s.o.quaternion.copy(s.q); s.o.position.copy(s.p); }
  }
  function simpan() {
    for (const s of simpanan) { s.q.copy(s.o.quaternion); s.p.copy(s.o.position); }
    adaSimpanan = true;
  }

  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const sumbu = V(), pos = V(), kepala = Q(), arahL = V(), arahR = V();
  const campur = (o, n, s, t, m, g) => o.copy(n).lerp(t, m).lerp(s, g);
  // arah lengan: [biasa, slide, menunduk]. Menunduk: tangan depan ke depan, tangan belakang rileks di samping lutut
  const LENGAN = {
    LeftArm: [new THREE.Vector3(0.62, -0.75, 0.2), new THREE.Vector3(1, 0.05, 0.1), new THREE.Vector3(0.55, -0.7, 0.4)],
    LeftForeArm: [new THREE.Vector3(0.75, -0.5, 0.42), new THREE.Vector3(0.95, 0.25, 0.15), new THREE.Vector3(0.85, -0.1, 0.25)],
    RightArm: [new THREE.Vector3(-0.68, -0.7, 0.12), new THREE.Vector3(-1, -0.15, 0.1), new THREE.Vector3(-0.6, -0.75, 0.1)],
    RightForeArm: [new THREE.Vector3(-0.8, -0.45, 0.35), new THREE.Vector3(-0.95, -0.2, 0.2), new THREE.Vector3(-0.45, -0.6, 0.6)],
  };

  // k = keadaan dari fisika.js, waktu = detik
  // lompat = { tekuk: 0..1 lutut ditarik, pitch: papan mendongak (radian) }
  function terapkan(k, waktu, lompat) {
    rig.updateWorldMatrix(true, true);
    rig.getWorldQuaternion(rigQ);
    const m = k.menunduk, g = k.slide, j = lompat.tekuk;
    const angkatKaki = Math.sin(Math.PI * k.flip) * 0.17;   // kaki memberi ruang saat papan berputar

    // Pinggul: tinggi sesuai jongkok, sedikit naik-turun mengikuti jalan
    const goyang = Math.sin(waktu * 2.1) * 0.006 + Math.sin(waktu * 23) * 0.0015 * Math.min(1, k.v / 20);
    const tinggi = tinggiPinggul * Math.max(0.5, 0.9 - 0.3 * m - 0.24 * g - 0.3 * j) + goyang;
    pos.set(-0.02 + 0.03 * m, tinggiPapan + tinggi, -0.05 - 0.07 * m - 0.06 * g);
    badan.localToWorld(pos);
    T.Hips.parent.worldToLocal(pos);
    T.Hips.position.copy(pos);
    T.Hips.quaternion.slerp(asli.get(T.Hips), 0.8);
    for (const n of ['Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder']) {
      if (T[n]) T[n].quaternion.slerp(asli.get(T[n]), 0.75);
    }
    T.Hips.updateWorldMatrix(true, true);

    // Badan atas: menghadap agak ke depan, membungkuk saat menunduk
    const hadap = 0.35 + 0.65 * m - 0.1 * g;
    const bungkuk = 0.14 + 0.95 * m + 0.35 * g + 0.3 * j * (1 - m);
    putarRig(T.Spine, Y, hadap);
    sumbu.set(Math.cos(hadap), 0, -Math.sin(hadap));
    putarRig(T.Spine, sumbu, bungkuk);

    // Lengan
    for (const s of ['Left', 'Right']) {
      const [n1, s1, t1] = LENGAN[s + 'Arm'], [n2, s2, t2] = LENGAN[s + 'ForeArm'];
      arahkan(T[s + 'Arm'], T[s + 'ForeArm'], campur(arahL, n1, s1, t1, m, Math.max(g, j * 0.8)), 0.85);
      arahkan(T[s + 'ForeArm'], T[s + 'Hand'], campur(arahR, n2, s2, t2, m, Math.max(g, j * 0.8)), 0.85);
    }

    // Kepala selalu melihat ke arah laju
    const yawKepala = 1.2 + g * k.sisiSlide * 0.35;
    kepala.setFromAxisAngle(Y, yawKepala).multiply(duniaAsli.Head);
    setelDunia(T.Head, kepala);

    kaki('Left', 0.25, angkatKaki + 0.25 * Math.sin(lompat.pitch));
    kaki('Right', -0.25, angkatKaki - 0.25 * Math.sin(lompat.pitch));
  }

  return { terapkan, kembalikan, simpan };
}
