// ===== DASAR SUARA =====
let ac, bisu = localStorage.getItem("bisu") === "1", langkahW = 0, nada = 0, musikMain = false, coba = false;
const lagu = new Audio(); lagu.loop = true; lagu.volume = .5;

function bunyi(dari, ke, lama, jenis = "sine", vol = .12) {
  if (bisu || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = jenis; o.frequency.setValueAtTime(dari, t); o.frequency.exponentialRampToValueAtTime(ke, t + lama);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + lama);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + lama);
}

// ===== KLIK DAN LOMPAT =====
addEventListener("pointerdown", e => {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  ac.resume();
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "lompat") bunyi(220, 950, .25, "triangle", .2); // tuing
  else bunyi(700, 500, .07, "square", .06);
}, true);

// ===== SUARA JALAN =====
const gerakSuara = gerak;
gerak = (k, t, d) => {
  gerakSuara(k, t, d);
  if (d.x === undefined && d.j && !d.u && t - langkahW > 290) { langkahW = t; bunyi(140, 60, .08, "triangle", .2); }
};

// ===== MUSIK =====
const PULAU = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 880, 784, 659, 587];
setInterval(() => {
  if ($("arena")) { const n = PULAU[nada++ % PULAU.length]; bunyi(n, n, .28, "sine", .05); }
  const b = $("bengkel");
  if (!b) coba = false;
  const boleh = !bisu && b && (coba || (musikMain && !b.querySelector(".atas")));
  if (!boleh) lagu.pause();
  else if (lagu.src && lagu.paused) lagu.play().catch(() => {});
}, 320);

async function muatLagu(sid) {
  const data = (await db.ref("suaraData/" + sid).get()).val();
  if (data) lagu.src = data;
}

const mainAsli = mainkan;
mainkan = async (id, p) => {
  musikMain = false; coba = false; lagu.pause(); lagu.removeAttribute("src");
  db.ref("musikPeta/" + id).get().then(async s => {
    if (s.val()) { await muatLagu(s.val().s); musikMain = true; }
  }).catch(salah);
  return mainAsli(id, p);
};

// ===== MUSIK GAME DI EDITOR =====
function panelMusik(idPeta) {
  const w = el("div");
  w.style.cssText = "position:absolute;left:20%;top:8px;width:60%;max-height:90%;overflow:auto;background:#102638f5;padding:12px;border-radius:14px;z-index:50";
  const file = el("input"), judul = el("input"), cari = el("input"), daftar = el("div");
  file.type = "file"; file.accept = "audio/*";
  judul.placeholder = "Nama musik"; judul.maxLength = 40;
  cari.placeholder = "Cari di Toolbox musik";
  let publik = false, semua = [];
  const tPublik = el("button", "Publish ke Toolbox: TIDAK", "lebar", () => {
    publik = !publik; tPublik.textContent = "Publish ke Toolbox: " + (publik ? "YA" : "TIDAK");
  });
  const pakai = sid => db.ref("musikPeta/" + idPeta).set({ d: uid, s: sid }).then(() => pesan("Musik game tersimpan")).catch(salah);
  const dengar = async sid => { lagu.pause(); await muatLagu(sid); coba = true; };
  const tampilkan = list => daftar.replaceChildren(...list.map(([sid, m]) => {
    const r = el("div");
    r.append(el("p", `🎵 ${m.nama} · @${m.oleh}`), el("button", "▶ Dengar", "", () => dengar(sid)), el("button", "✔ Pakai", "utama", () => pakai(sid)));
    return r;
  }));
  const saring = () => tampilkan(semua.filter(([, m]) => m.nama.toLowerCase().includes(cari.value.toLowerCase())));
  const segarkan = async () => {
    const d = (await db.ref("suara").get()).val() || {};
    semua = Object.entries(d).filter(([, m]) => m.publik || m.d === uid).reverse();
    saring();
  };
  cari.oninput = saring;
  const simpan = el("button", "💾 Upload dan pakai", "utama lebar", () => {
    const f = file.files[0];
    if (!f) return pesan("Pilih file musik dulu");
    if (!f.type.startsWith("audio/")) return pesan("Hanya file suara atau musik");
    if (f.size > 1500000) return pesan("Maksimal 1,5 MB");
    simpan.disabled = true;
    const r = new FileReader();
    r.onload = async () => {
      try {
        const sid = db.ref("suara").push().key;
        await db.ref("suara/" + sid).set({ d: uid, oleh: nama, nama: judul.value.trim() || f.name.slice(0, 40), publik, w: Date.now() });
        await db.ref("suaraData/" + sid).set(r.result);
        await pakai(sid); segarkan();
      } catch (e) { salah(e); }
      simpan.disabled = false;
    };
    r.readAsDataURL(f);
  });
  w.append(el("h3", "🎵 Musik game"), file, judul, tPublik, simpan,
    el("button", "🎲 Musik acak", "lebar", () => { if (semua.length) { const [sid, m] = semua[Math.floor(Math.random() * semua.length)]; pesan(m.nama); dengar(sid); tampilkan([[sid, m]]); } }),
    cari, daftar,
    el("button", "🔇 Hapus musik game", "lebar", () => db.ref("musikPeta/" + idPeta).set({ d: uid, s: "" }).then(() => pesan("Dihapus")).catch(salah)),
    el("button", "Tutup", "lebar", () => { coba = false; lagu.pause(); w.remove(); }));
  $("bengkel").append(w);
  segarkan().catch(salah);
}

const studioAsli = bukaStudio;
bukaStudio = async id => {
  await studioAsli(id);
  const atas = document.querySelector("#bengkel .atas");
  if (atas) atas.append(el("button", "🎵", "", () => panelMusik(id)));
};

// ===== SAKLAR SUARA DI MENU =====
const tSuara = el("button", bisu ? "🔇 Suara: OFF" : "🔊 Suara: ON", "lebar", () => {
  bisu = !bisu; localStorage.setItem("bisu", bisu ? "1" : "0");
  tSuara.textContent = bisu ? "🔇 Suara: OFF" : "🔊 Suara: ON";
});
$("keluar").before(tSuara);
