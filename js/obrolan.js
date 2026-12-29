// ============================================================
// Layar chat sebelum balapan: lawan (Vinz atau Acaz) mengajak balapan lewat pesan.
// Mengubah isi chat: ganti saja kalimat di NASKAH.
// ============================================================
const NASKAH = {
  vinz: {
    // kalimat pembuka: baru = belum pernah balapan, menang/kalah = hasil pemain di balapan terakhir
    baru: ['you awake? the road is empty', "wait, you're at the top already?"],
    menang: ["okay, that last one didn't count", 'it counted. you owe me ramen'],
    kalah: ['still thinking about that last race?', 'my wheels were cold'],
    map: {
      pagi: "Hill. fog's still low. first one down gets breakfast",
      siang: 'Village. no clouds, no excuses',
      senja: 'Entrance. sun is almost gone, hurry up',
      malam: 'Downtown. raining. loser buys ramen',
    },
    tutup: 'so are you coming or not',
    pindah: ['fine.', 'picky.', 'ok, how about here'],
  },
  acaz: {
    baru: ['found my headphones! where are you?', 'just woke up. why?'],
    menang: ['I let you have that one', 'sure you did'],
    kalah: ['that last run was so much fun', 'for you, maybe'],
    map: {
      pagi: 'Hill. the tea fields look unreal right now',
      siang: "Village. bring water, it's hot",
      senja: 'Entrance. the whole sky is pink, come see',
      malam: "Downtown. all the signs are on. don't slip",
    },
    tutup: 'race you to the bottom?',
    pindah: ['sure!', 'ok wait, what about here', 'you are so picky'],
  },
};
const el = (id) => document.getElementById(id);

export function buatObrolan({ bunyi }) {
  const isi = el('chat-isi'), tenang = matchMedia('(prefers-reduced-motion: reduce)');
  let siapa = 'vinz', giliran = 0, kaliPindah = 0;      // giliran naik setiap chat dibuka/ditutup, supaya pesan lama tidak menyusul
  const tunggu = (ms) => new Promise((ok) => setTimeout(ok, tenang.matches ? 0 : ms));

  function balon(teks, dariku, foto) {
    const b = document.createElement('div'); b.className = dariku ? 'balon aku' : 'balon';
    if (foto) { const g = document.createElement('img'); g.src = `gambar/${foto}.jpg`; g.alt = ''; b.append(g); b.classList.add('berfoto'); }
    const p = document.createElement('p'); p.textContent = teks; b.append(p);
    isi.append(b); isi.scrollTop = isi.scrollHeight;
    bunyi(dariku ? 720 : 520);
  }
  async function dariLawan(no, daftar) {
    for (const [teks, foto] of daftar) {
      el('chat-status').textContent = 'typing...';
      const t = document.createElement('div'); t.className = 'balon ketik'; t.innerHTML = '<i></i><i></i><i></i>'; t.setAttribute('aria-hidden', 'true');
      isi.append(t); isi.scrollTop = isi.scrollHeight;
      await tunggu(420 + teks.length * 9);
      t.remove();
      if (no !== giliran) return false;
      balon(teks, false, foto);
      await tunggu(180);
      if (no !== giliran) return false;
    }
    el('chat-status').textContent = 'online';
    return true;
  }
  return {
    async buka(id, map, hasil) {
      const no = ++giliran; siapa = id; kaliPindah = 0;
      const n = NASKAH[id], [sapa, jawab] = n[hasil] ?? n.baru;
      isi.replaceChildren();
      if (!await dariLawan(no, [[sapa]])) return;
      await tunggu(380); if (no !== giliran) return;
      balon(jawab, true);
      await dariLawan(no, [[n.map[map], map], [n.tutup]]);
    },
    // pemain minta map lain
    async pindah(map) {
      const no = ++giliran, n = NASKAH[siapa];
      isi.querySelectorAll('.ketik').forEach((t) => t.remove());
      balon('somewhere else?', true);
      await dariLawan(no, [[n.pindah[kaliPindah++ % n.pindah.length]], [n.map[map], map]]);
    },
    async berangkat() {
      const no = ++giliran;
      isi.querySelectorAll('.ketik').forEach((t) => t.remove());
      balon('on my way', true);
      await tunggu(420);
      return no === giliran;
    },
    tutup() { giliran++; },
  };
}
