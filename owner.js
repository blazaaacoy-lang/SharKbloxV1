// DASAR
const OWNER = "N5pCmCFEKzWJrBMLX8P3micpDQ63";
const ALASAN = ["cheat", "pacaran", "chat tidak pantas", "item/game tidak pantas", "lainnya"];
const akuOwner = () => uid === OWNER;
let verif = {}, adeganGame = null, kabut = false, terbang = false, tinggiTerbang = 12, lempar = 0;

document.head.insertAdjacentHTML("beforeend", `<style>
body.verif #saya::before{content:"✔ ";color:#3ea6ff}
.centang{color:#3ea6ff}
#blokir{position:fixed;inset:0;z-index:50;background:#08141d;display:grid;place-items:center;text-align:center;padding:30px}
</style>`);

// CENTANG BIRU
const kartuVerif = kartu;
kartu = (p, klik) => {
  const k = kartuVerif(p, klik);
  if (verif[p.username]) k.insertBefore(el("span", "✔ ", "centang"), k.lastChild);
  return k;
};

// LAPOR
function kirimLapor(t, alasan) {
  db.ref("lapor").push({ d: uid, dn: nama, jenis: t.jenis, id: t.id, item: t.item || "", label: t.label, alasan, w: Date.now() })
    .then(() => pesan("Laporan terkirim")).catch(salah);
}
const pilihAlasan = (wadah, t) => wadah.replaceChildren(el("h3", "Lapor " + t.label),
  ...ALASAN.map(a => el("button", a, "lebar", () => { kirimLapor(t, a); wadah.replaceChildren(el("p", "Terima kasih")); })));
const lembarLapor = t => { const w = el("div"); pilihAlasan(w, t); buka(w); };
const profilLapor = bukaProfil;
bukaProfil = id => {
  profilLapor(id);
  $("isi").append(el("button", "🚩 Lapor", "lebar", () => lembarLapor({ jenis: "user", id, label: teman[id].display })));
};
const kartuLapor = kartuItem;
kartuItem = (id, teks, aksi) => {
  const k = kartuLapor(id, teks, aksi), it = items[id];
  if (it.pembuat !== uid) k.append(el("button", "🚩 Lapor", "", () => lembarLapor({ jenis: "item", id: it.pembuat, item: id, label: it.nama })));
  if (akuOwner()) k.append(el("button", "👑 Hapus", "", () => db.ref("item/" + id).remove().then(() => pesan("Dihapus")).catch(salah)));
  return k;
};

// KELOLA PEMAIN
async function kelola(id) {
  const n = (await db.ref("profil/" + id + "/username").get()).val();
  const angka = el("input"); angka.type = "number"; angka.placeholder = "Jumlah (hari / Card / Roxut)";
  const alasan = el("input"); alasan.placeholder = "Alasan ban";
  const jalan = (teks, f) => el("button", teks, "lebar", () => f(Math.floor(+angka.value)).then(() => pesan("Berhasil")).catch(salah));
  const hari = (j, f) => j > 0 ? f(Date.now() + j * 864e5) : Promise.reject(Error("Isi jumlah hari"));
  const uang = m => j => j ? db.ref(`users/${id}/dompet/${m}`).transaction(v => Math.max(0, (v || 0) + j)) : Promise.reject(Error("Isi jumlah"));
  buka(el("h2", "👤 @" + n), angka, alasan,
    jalan("⛔ Ban (hari)", j => hari(j, sampai => db.ref("ban/" + id).set({ sampai, alasan: alasan.value }))),
    jalan("✅ Buka ban", () => db.ref("ban/" + id).remove()),
    jalan("🦈 Beri Plus (hari)", j => hari(j, s => db.ref("profil/" + id + "/plus").set(s))),
    jalan("Cabut Plus", () => db.ref("profil/" + id + "/plus").set(0)),
    jalan(verif[n] ? "Cabut centang biru" : "✔ Beri centang biru", () => db.ref("verif/" + n).set(verif[n] ? null : true)),
    jalan("🃏 Tambah Card (minus = kurangi)", uang("card")),
    jalan("⬡ Tambah Roxut (minus = kurangi)", uang("roxut")));
}
async function bukaLaporan() {
  const data = (await db.ref("lapor").get()).val() || {};
  const list = Object.entries(data).reverse().map(([kunci, l]) => {
    const k = el("div", `@${l.dn} melaporkan "${l.label}": ${l.alasan}`, "kosong");
    const beres = () => db.ref("lapor/" + kunci).remove().then(() => k.remove()).catch(salah);
    k.append(el("button", "Kelola / ban", "utama lebar", () => kelola(l.id)), el("button", "Abaikan", "lebar", beres));
    if (l.item) k.append(el("button", "Hapus item", "lebar", () => db.ref("item/" + l.item).remove().then(beres).catch(salah)));
    return k;
  });
  buka(el("h2", "📨 Laporan"), ...(list.length ? list : [el("p", "Kosong")]));
}
function cariPemain(judul, lanjut) {
  const i = el("input"); i.placeholder = "Nama pengguna";
  buka(el("h2", judul), i, el("button", "Cari", "utama lebar", async () => {
    const n = i.value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(n)) return pesan("Nama tidak valid");
    const id = (await db.ref("cari/" + n).get()).val();
    id ? lanjut(id, n) : pesan("Tidak ditemukan");
  }));
}

// EFEK DI DALAM GAME
const adeganAsli = adeganBaru;
adeganBaru = () => {
  const s = adeganAsli();
  s.fog = new THREE.Fog("#9aa7b0", kabut ? 8 : 500, kabut ? 45 : 1000);
  return adeganGame = s;
};
const gerakOwner = gerak;
gerak = (k, t, d) => {
  gerakOwner(k, t, d);
  if (d.x !== undefined || !$("arena")) return; // hanya karakter sendiri
  const p = k.g.position;
  k.g.rotation.x = 0;
  if (lempar) {
    const u = (t - lempar) / 1500;
    if (u >= 1) lempar = 0;
    else {
      p.y = Math.max(0, Math.sin(Math.PI * u) * 25);
      if (Math.hypot(p.x + .35, p.z) < 38) p.x += .35;
      k.g.rotation.x = u * 12.56;
    }
  } else if (terbang) p.y = tinggiTerbang;
};

function keluarPaksa() {
  if (typeof globalThis.__keluarGameAktif === "function") {
    globalThis.__keluarGameAktif();
    return;
  }
  if ($("arena")) {
    const b = [...$("panel").querySelectorAll("button")]
      .find(x => x.textContent.includes("Keluar"));
    if (b) b.click();
  }
}

async function menuArena() {
  const panel = $("panel"), isi = (await ruang.get()).val() || {};
  const lain = Object.entries(isi).filter(([id]) => id !== uid);
  if (!akuOwner()) return;
  
  
function pasangMenuGame({ logo, panel, ruangGame, keluar, reset }) {
  globalThis.__keluarGameAktif = keluar;

  const tutup = () => panel.classList.add("sembunyi");

  logo.onclick = async () => {
    if (!panel.classList.contains("sembunyi")) {
      tutup();
      return;
    }

    panel.classList.remove("sembunyi");
    panel.replaceChildren(el("p", "Memuat pemain..."));

    try {
      const data = (await ruangGame.get()).val() || {};
      const pemain = Object.entries(data).filter(([id]) => id !== uid);

      const daftar = () => [
        el("h3", "👥 Pemain dalam server"),
        el("p", `Jumlah pemain: ${Object.keys(data).length}`)
      ];

      const isi = daftar();

      for (const [id, d] of pemain) {
        isi.push(
          el("p", "👤 " + (d.n || "Pemain")),
          el("button", "🚩 Laporkan", "lebar", () =>
            lembarLapor({
              jenis: "user",
              id,
              label: d.n || "Pemain"
            })
          )
        );
      }

      if (akuOwner()) {
        isi.push(
          el("button", "👑 Perintah Owner", "utama lebar", () => {
            const perintah = [
              el("h3", "👑 Perintah Owner"),
              el("p", "Kelola pemain di server ini.")
            ];

            for (const [id, d] of pemain) {
              perintah.push(
                el("p", "👤 " + (d.n || "Pemain")),
                el("button", "Kick pemain", "lebar", () =>
                  db.ref("perintah/" + id)
                    .set({ a: "kick", w: Date.now() })
                    .catch(salah)
                )
              );
            }

            perintah.push(el("button", "⬅ Kembali", "lebar", () =>
              panel.replaceChildren(...isi)
            ));

function keluarPaksa() {
  if (typeof globalThis.__keluarGameAktif === "function") {
    globalThis.__keluarGameAktif();
    return;
  }
}

function pasangMenuGame({ logo, panel, ruangGame, keluar, reset }) {
  const tutup = () => panel.classList.add("sembunyi");

  const keluarAman = () => {
    if (globalThis.__keluarGameAktif === keluarAman) {

function pasangMenuGame({ logo, panel, ruangGame, keluar, reset }) {
  const tutup = () => panel.classList.add("sembunyi");

  const keluarAman = () => {
    if (globalThis.__keluarGameAktif === keluarAman) {
      globalThis.__keluarGameAktif = null;
    }
    keluar();
  };

  globalThis.__keluarGameAktif = keluarAman;

  logo.onclick = async () => {
    if (!panel.classList.contains("sembunyi")) {
      tutup();
      return;
    }

    panel.classList.remove("sembunyi");
    panel.replaceChildren(el("p", "Memuat pemain..."));

    try {
      const data = (await ruangGame.get()).val() || {};
      const pemain = Object.entries(data).filter(([id]) => id !== uid);
      const isi = [
        el("h3", "👥 Pemain dalam server"),
        el("p", `Jumlah pemain: ${Object.keys(data).length}`)
      ];

      for (const [id, d] of pemain) {
        isi.push(
          el("p", "👤 " + (d.n || "Pemain")),
          el("button", "🚩 Laporkan", "lebar", () =>
            lembarLapor({
              jenis: "user",
              id,
              label: d.n || "Pemain"
            })
          )
        );
      }

      if (akuOwner()) {
        isi.push(el("button", "👑 Perintah Owner", "utama lebar", () => {
          const perintah = [el("h3", "👑 Perintah Owner")];

          for (const [id, d] of pemain) {
            perintah.push(
              el("p", "👤 " + (d.n || "Pemain")),
              el("button", "Kick pemain", "lebar", () =>
                db.ref("perintah/" + id)
                  .set({ a: "kick", w: Date.now() })
                  .catch(salah)
              )
            );
          }

          perintah.push(el("button", "⬅ Kembali", "lebar", () =>
            panel.replaceChildren(...isi)
          ));
          panel.replaceChildren(...perintah);
        }));
      }

      if (typeof reset === "function") {
        isi.push(el("button", "🔄 Reset karakter", "lebar", () => {
          tutup();
          reset();
        }));
      }

      isi.push(
        el("button", "▶ Lanjut / Resume", "utama lebar", tutup),
        el("button", "🚪 Keluar server", "lebar", keluarAman)
      );

      panel.replaceChildren(...isi);
    } catch (e) {
      panel.replaceChildren(
        el("p", "Gagal memuat pemain."),
        el("button", "Tutup", "lebar", tutup)
      );
    }
  };
}
// MENU DAN MULAI
$("keluar").before(el("button", "🚩 Lapor pengguna", "lebar", () =>
  cariPemain("🚩 Lapor pengguna", (id, n) => lembarLapor({ jenis: "user", id, label: "@" + n }))));
auth.onAuthStateChanged(u => {
  if (!u) return;
  uid = u.uid;
  if (akuOwner()) $("keluar").before(el("button", "👑 Laporan", "utama lebar", bukaLaporan),
    el("button", "👑 Kelola pemain", "utama lebar", () => cariPemain("👑 Kelola pemain", kelola)));
  db.ref("verif").on("value", s => {
    verif = s.val() || {}; document.body.classList.toggle("verif", !!verif[u.email.split("@")[0]]); gambarTeman();
  });
  db.ref("efek/kabut").on("value", s => {
    kabut = !!s.val();
    if (adeganGame) { adeganGame.fog.near = kabut ? 8 : 500; adeganGame.fog.far = kabut ? 45 : 1000; }
  });
  db.ref("perintah/" + uid).on("value", s => {
    const c = s.val();
    if (!c) return;
    s.ref.remove();
    if (Date.now() - c.w > 15000) return;
    if (c.a === "kick") { keluarPaksa(); pesan("Kamu di-kick"); }
    if (c.a === "fling" && $("arena")) lempar = performance.now();
  });
  db.ref("ban/" + uid).on("value", s => {
    const b = s.val(), kena = b && b.sampai > Date.now();
    if ($("blokir")) $("blokir").remove();
    if (!kena) return;
    keluarPaksa();
    const layar = el("div", `⛔ Akunmu diblokir sampai ${new Date(b.sampai).toLocaleString("id-ID")}. ${b.alasan || ""}`);
    layar.id = "blokir"; document.body.append(layar);
  });
});
