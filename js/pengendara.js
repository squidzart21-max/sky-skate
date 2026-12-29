// ============================================================
// Satu pengendara: karakter + papan + bayangan.
// Dipakai untuk pemain dan lawan.
// ============================================================
import * as THREE from 'three';
import { buatPose } from './pose.js';
import { teksturBulat } from './gambarRintangan.js';

export const halus = (a, b, laju, dt) => a + (b - a) * (1 - Math.exp(-laju * dt));
const m4 = new THREE.Matrix4(), pusat = new THREE.Vector3();

export class Pengendara {
  constructor(scene) {
    this.akar = new THREE.Group();       // posisi & arah di jalan
    this.rig = new THREE.Group();        // berputar saat slide
    this.badan = new THREE.Group();      // karakter, miring saat belok
    this.papan = new THREE.Group();
    this.papan.rotation.order = 'ZYX';   // flip dulu, baru mendongak
    this.rig.add(this.papan, this.badan);
    this.akar.add(this.rig);
    this.bayangan = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 0.8).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: teksturBulat(), transparent: true, depthWrite: false })
    );
    scene.add(this.akar, this.bayangan);
    this.arah = new THREE.Vector3(1, 0, 0);
    this.tekuk = 0; this.pitch = 0; this.serap = 0;
    this.tinggiPapan = 0.12;
    this.jatuh = null;                   // null | 'tepi' | 'jalan'
    this.gerak = new THREE.Vector3(); this.gerakPapan = new THREE.Vector3();
    this.waktuJatuh = 0;
  }

  // Menyiapkan satu setelan (model + animasi) lalu memakainya. Hasilnya disimpan supaya bisa dipakai lagi lewat pakai()
  pasangKarakter(model, klip, tinggiPapan) {
    this.tinggiPapan = tinggiPapan;
    this.badan.add(model);
    const set = { model, pose: buatPose(this.rig, this.badan, model, tinggiPapan), mixer: new THREE.AnimationMixer(model), aksiCruise: null, aksiJatuh: null };
    const cari = (n) => klip.find((a) => a.name === n);
    if (cari('cruise')) { set.aksiCruise = set.mixer.clipAction(cari('cruise')); set.aksiCruise.play(); }
    if (cari('fall')) {
      set.aksiJatuh = set.mixer.clipAction(cari('fall'));
      set.aksiJatuh.setLoop(THREE.LoopOnce); set.aksiJatuh.clampWhenFinished = true; set.aksiJatuh.timeScale = 1.7;
    }
    this.pakai(set);
    return set;
  }
  pakai(set) {
    if (this.model && this.model !== set.model) this.badan.remove(this.model);
    this.badan.add(set.model);
    Object.assign(this, set);
  }

  // Kembali berdiri di atas papan
  pulih() {
    this.jatuh = null;
    this.papan.position.set(0, 0, 0); this.papan.rotation.set(0, 0, 0);
    this.badan.position.set(0, 0, 0); this.badan.rotation.set(0, 0, 0);
    this.aksiJatuh?.stop();
    this.aksiCruise?.reset().play();
  }

  // jenis 'tepi': terlempar ke awan. 'jalan': terguling di aspal.
  mulaiJatuh(jenis, k) {
    this.jatuh = jenis; this.waktuJatuh = 0;
    this.gerak.copy(this.arah).multiplyScalar(k.v * 0.75); this.gerak.y += 2.2;
    this.naik = 2.6; this.tinggi = k.y;
    this.gerakPapan.set(jenis === 'jalan' ? 5 : 1.5, 0.8, k.d > 0 ? -0.8 : 0.8);
    this.pose?.kembalikan();
    if (this.aksiJatuh) { this.aksiCruise?.stop(); this.aksiJatuh.reset().play(); }
  }

  tempatkan(k, f, dt, bayanganTebal) {
    if (this.jatuh === 'tepi') {
      this.waktuJatuh += dt;
      this.gerak.y -= 9.8 * dt;
      this.akar.position.addScaledVector(this.gerak, dt);
      this.papan.position.addScaledVector(this.gerakPapan, dt);
      this.papan.rotation.x += dt * 5; this.papan.rotation.z += dt * 2;
      this.bayangan.visible = false;
      return;
    }
    this.akar.position.copy(f.pos).addScaledVector(f.samping, k.d);
    this.arah.copy(f.maju).multiplyScalar(Math.cos(k.arah)).addScaledVector(f.samping, Math.sin(k.arah));
    const z = pusat.crossVectors(this.arah, f.atas);
    this.akar.quaternion.setFromRotationMatrix(m4.makeBasis(this.arah, f.atas, z));

    const b = this.bayangan, putar = -k.sisiSlide * k.slide * 1.15, tinggi = this.jatuh ? this.tinggi : k.y;
    b.visible = Math.abs(k.d) < 4;
    b.position.copy(this.akar.position).addScaledVector(f.atas, 0.03);
    b.quaternion.copy(this.akar.quaternion); b.rotateY(putar);
    b.scale.setScalar(1 - 0.35 * Math.min(1, tinggi));
    b.material.opacity = bayanganTebal - 0.2 * Math.min(1, tinggi);

    if (this.jatuh === 'jalan') {
      // badan terguling di jalan, papan menggelinding ke depan
      this.waktuJatuh += dt;
      this.naik -= 9.8 * dt;
      this.tinggi = Math.max(0, this.tinggi + this.naik * dt);
      if (this.tinggi === 0) this.naik = 0;
      this.badan.position.y = this.tinggi - this.tinggiPapan * Math.min(1, this.waktuJatuh * 4);
      this.badan.rotation.x = halus(this.badan.rotation.x, 0, 6, dt);
      this.rig.rotation.y = halus(this.rig.rotation.y, 0, 6, dt);
      const p = this.gerakPapan;
      p.x *= Math.exp(-1.2 * dt);
      this.papan.position.x += p.x * dt; this.papan.position.z += p.z * dt * 0.6;
      this.papan.position.y = Math.max(0, Math.sin(Math.min(1, this.waktuJatuh * 1.8) * Math.PI) * 0.5);
      this.papan.rotation.x = Math.min(1, this.waktuJatuh * 1.8) * Math.PI * 2;
      return;
    }
    this.akar.position.addScaledVector(f.atas, k.y);

    // Slide: papan memutar menyamping, badan condong melawan arah laju
    this.rig.rotation.y = putar;
    const miring = k.belok * 0.3 * Math.min(1, k.v / 14) * (1 - k.slide) + k.sisiSlide * k.slide * 0.42;
    this.badan.rotation.x = miring;
    // Lompat: papan mendongak, lutut ditarik, lalu meredam saat mendarat
    this.serap *= Math.exp(-7 * dt);
    this.pitch = halus(this.pitch, k.udara ? THREE.MathUtils.clamp(k.vy * 0.1, -0.08, 0.42) : 0, 16, dt);
    this.tekuk = halus(this.tekuk, k.udara ? 1 : this.serap, k.udara ? 11 : 18, dt);
    this.papan.rotation.set(miring * 0.3 + k.flip * Math.PI * 2, 0, this.pitch);
    pusat.set(0, this.tinggiPapan / 2, 0).applyEuler(this.papan.rotation);   // putar di tengah papan
    this.papan.position.set(-pusat.x, this.tinggiPapan / 2 - pusat.y, -pusat.z);
  }

  animasi(k, waktu, dt) {
    if (!this.mixer) return;
    const naik = !this.jatuh && this.pose;
    if (naik) this.pose.kembalikan();
    this.mixer.update(dt);
    if (naik) { this.pose.simpan(); this.pose.terapkan(k, waktu, this); }
  }
}
