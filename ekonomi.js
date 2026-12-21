// DASAR
const HARGA_PLUS = 1000, BULAN = 30 * 864e5;
let dompet = {}, kabar = {}, dibaca = 0;
const hariIni = () => new Date().toLocaleDateString("sv");
const aktifPlus = p => !!p && p.plus > Date.now();
const akun = k => db.ref("users/" + uid + "/" + k);
const ubahDompet = ubah => akun("dompet").transaction(d => {
  d = d || {};
  if (d.hari !== hariIni()) Object.assign(d, { hari: hariIni(), main: 0, klaim: null });
  return ubah(d);
});
const kirimKabar = (ke, t, id) => db.ref("kabar/" + ke + "/" + (id || db.ref().push().key))
  .set({ t: t.slice(0, 100), d: uid, w: Date.now() });

document.head.insertAdjacentHTML("beforeend", `<style>
.emas{filter:sepia(1) saturate(8) hue-rotate(-10deg)}
body.plus #saya::after{content:" 🦈";filter:sepia(1) saturate(8) hue-rotate(-10deg)}
</style>`);

// LOGO HIU EMAS DI TEMAN
const kartuAvatar = kartu;
kartu = (p, klik) => {
  const k = kartuAvatar(p, klik);
  if (aktifPlus(p)) k.insertBefore(el("span", "🦈", "emas"), k.lastChild);
  return k;
};

// MISI
const MISI = [
  ["masuk", "Masuk hari ini", 0, 20],
  ["main1", "Main 1 game (1 menit)", 1, 30],
  ["main3", "Main 3 game (1 menit)", 3, 100]
];
function bukaMisi() {
  buka(el("h2", "🎯 Misi harian"), el("p", "Card: " + (dompet.card || 0)),
    ...MISI.map(([id, teks, perlu, hadiah]) => {
      const sudah = dompet.hari === hariIni() && dompet.klaim && dompet.klaim[id];
      const main = dompet.hari === hariIni() ? dompet.main || 0 : 0;
      const b = el("button", `${teks}: ${sudah ? "selesai" : "klaim " + hadiah + " Card"}`, "lebar", async () => {
        await ubahDompet(d => {
          if ((d.klaim && d.klaim[id]) || (d.main || 0) < perlu) return;
          d.klaim = { ...d.klaim, [id]: true }; d.card = (d.card || 0) + hadiah; return d;
        });
        bukaMisi();
      });
      b.disabled = sudah || main < perlu;
      b.style.opacity = b.disabled ? .5 : 1;
      return b;
    }),
    el("p", "Misi beli item dan buat item segera hadir", "kosong"));
}

// TUKAR CARD JADI ROXUT
function bukaRoxut() {
  buka(el("h2", "⬡ Beli Roxut"), el("p", `Card: ${dompet.card || 0} · Roxut: ${dompet.roxut || 0}`),
    ...[10, 80, 400, 1000].map(n => el("button", `⬡ ${n} Roxut = ${n * 10} Card`, "lebar", async () => {
      const h = await ubahDompet(d => {
        if ((d.card || 0) < n * 10) return;
        d.card -= n * 10; d.roxut = (d.roxut || 0) + n; return d;
      });
      if (!h.committed) return pesan("Card kurang");
      bukaRoxut();
    })));
}

// SHARKBLOX PLUS
function bukaPlus() {
  buka(el("h2", "🦈 SharKblox Plus"),
    el("p", "Logo hiu emas, +50 Roxut dan +200 Card tiap hari kamu masuk.", "kosong"),
    el("p", aktifPlus(saya) ? "Aktif sampai " + new Date(saya.plus).toLocaleDateString("id-ID") : "Belum aktif"),
    el("button", `Beli 30 hari: ⬡ ${HARGA_PLUS}`, "utama lebar", async () => {
      const h = await ubahDompet(d => {
        if ((d.roxut || 0) < HARGA_PLUS) return;
        d.roxut -= HARGA_PLUS; return d;
      });
      if (!h.committed) return pesan("Roxut kurang");
      await db.ref("profil/" + uid + "/plus").set(Math.max(saya.plus || 0, Date.now()) + BULAN);
      pesan("Plus aktif!"); setTimeout(bukaPlus, 500);
    }));
}
function bonusPlus() {
  if (!aktifPlus(saya) || dompet.plusHari === hariIni()) return;
  ubahDompet(d => {
    if (d.plusHari === hariIni()) return;
    d.plusHari = hariIni(); d.roxut = (d.roxut || 0) + 50; d.card = (d.card || 0) + 200; return d;
  });
}

// LANJUTKAN BERMAIN DAN FAVORIT
async function bukaRiwayat() {
  const r = Object.values((await akun("riwayat").get()).val() || {});
  const bagian = (judul, urut) => [el("h3", judul), ...[...r].sort(urut).map(g =>
    el("button", `${g.nama} · ${g.kali}x`, "lebar", detailGame))];
  buka(el("h2", "🕘 Lanjutkan bermain"), ...(r.length ? [
    ...bagian("Baru dimainkan", (a, b) => b.terakhir - a.terakhir),
    ...bagian("Paling sering", (a, b) => b.kali - a.kali),
    ...bagian("Dari yang pertama", (a, b) => a.pertama - b.pertama)
  ] : [el("p", "Belum pernah main", "kosong")]));
}
async function detailGame() {
  await bukaGame();
  const f = akun("favorit/pulau");
  const b = el("button", "", "lebar", async () => { (await f.get()).exists() ? await f.remove() : await f.set(NAMA_GAME); tulis(); });
  const tulis = async () => b.textContent = (await f.get()).exists() ? "★ Difavoritkan" : "☆ Favoritkan";
  tulis(); $("isi").append(b);
}
document.querySelectorAll(".sampul").forEach(s => s.parentElement.onclick = detailGame);
async function bukaFavorit() {
  const f = Object.values((await akun("favorit").get()).val() || {});
  buka(el("h2", "⭐ Favorit"), ...(f.length ? f.map(n => el("button", n, "lebar", detailGame)) : [el("p", "Belum ada", "kosong")]));
}

// PESAN / NOTIFIKASI
function bukaPesan() {
  const list = Object.values(kabar).sort((a, b) => b.w - a.w);
  buka(el("h2", "✉️ Pesan"), ...list.map(m => el("p", m.t, "kosong")));
  akun("dibaca").set(Date.now());
}

// PENGATURAN
function bukaAtur() {
  const g = JSON.parse(localStorage.getItem("grafik") || "{}");
  const saklar = (k, teks) => el("button", `${teks}: ${g[k] ? "ON" : "OFF"}`, "lebar", () => {
    g[k] = !g[k]; localStorage.setItem("grafik", JSON.stringify(g)); bukaAtur();
  });
  buka(el("h2", "⚙️ Pengaturan"), saklar("tajam", "Grafik HD"), saklar("bayang", "Bayangan"),
    el("p", "Berlaku saat masuk game berikutnya. Matikan kalau HP lag."));
}

// MENU SAMPING
const menuPesan = el("button", "✉️ Pesan", "lebar", bukaPesan);
$("keluar").before(
  ...[["⭐ Favorit", bukaFavorit], ["🕘 Lanjutkan Bermain", bukaRiwayat], ["🎯 Misi", bukaMisi],
    ["⬡ Beli Roxut", bukaRoxut], ["🦈 SharKblox Plus", bukaPlus], ["⚙️ Pengaturan", bukaAtur],
    ["🛠️ Create Item", () => buka(el("h2", "🛠️ Create Item"), el("p", "Segera hadir", "kosong"))]
  ].map(([t, f]) => el("button", t, "lebar", f)), menuPesan);

// HITUNG PERMAINAN
let jamMain = null;
new MutationObserver(() => {
  if ($("arena") && !jamMain) {
    akun("riwayat/pulau").transaction(g => ({ nama: NAMA_GAME, pertama: (g && g.pertama) || Date.now(),
      terakhir: Date.now(), kali: ((g && g.kali) || 0) + 1 }));
    jamMain = setTimeout(() => ubahDompet(d => { d.main = (d.main || 0) + 1; return d; }), 60000);
  } else if (!$("arena") && jamMain) { clearTimeout(jamMain); jamMain = null; }
}).observe(document.body, { childList: true });

// MULAI
auth.onAuthStateChanged(u => {
  if (!u) return;
  uid = u.uid;
  const lencana = () => {
    const baru = Object.values(kabar).filter(m => m.w > dibaca).length;
    menuPesan.textContent = "✉️ Pesan" + (baru ? ` (${baru})` : "");
  };
  const saldo = () => $("laci").querySelector("p").textContent = `⬡ ${dompet.roxut || 0} Roxut · 🃏 ${dompet.card || 0} Card`;
  akun("dompet").on("value", s => { dompet = s.val() || {}; saldo(); bonusPlus(); });
  db.ref("profil/" + uid + "/plus").on("value", s => {
    saya.plus = s.val() || 0; document.body.classList.toggle("plus", aktifPlus(saya)); bonusPlus();
  });
  db.ref("kabar/" + uid).on("value", s => { kabar = s.val() || {}; lencana(); });
  akun("dibaca").on("value", s => { dibaca = s.val() || 0; lencana(); });
  for (const [id, t] of [["selamat", "Selamat datang di SharKblox!"], ["update1", "Update: Misi, Roxut, dan Plus sudah hadir"]])
    db.ref("kabar/" + uid + "/" + id).get().then(s => { if (!s.exists()) kirimKabar(uid, t, id); });
  db.ref("minta/" + uid).on("child_removed", s => setTimeout(async () => {
    if (!(await db.ref("teman/" + uid + "/" + s.key).get()).exists())
      kirimKabar(s.key, "@" + nama + " menolak permintaan temanmu");
  }, 1500));
});
