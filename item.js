// DATA ITEM
let items = {}, milik = {}, mode = "kustom";
const siap = {};
const muat = src => siap[src] ? Promise.resolve() : new Promise(ok => {
  const i = new Image();
  i.onload = () => { siap[src] = i; ok(); }; i.onerror = ok; i.src = src;
});
delete PILIHAN.baju; delete PILIHAN.celana;

document.head.insertAdjacentHTML("beforeend", `<style>
.toko{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}
.toko>div{background:#122433;border-radius:12px;padding:6px;font-size:12px;text-align:center}
.toko img{width:100%}.toko button{width:100%;font-size:12px;padding:8px 2px}
#cat canvas{width:100%;max-width:300px;display:block;margin:8px auto;touch-action:none;border:2px solid #00b8a9}
</style>`);

// PASANG ITEM KE KARAKTER
const karakterAsli = buatKarakter;
buatKarakter = data => {
  const g = karakterAsli(data), d = data || {}, c = g.children;
  const bahan = (it, sisi) => {
    const src = it.t && it.t[sisi], img = typeof src === "string" ? siap[src] : src;
    if (!img) return new THREE.MeshLambertMaterial({ color: it.warna });
    const tx = new THREE.Texture(img); tx.needsUpdate = true;
    return new THREE.MeshLambertMaterial({ map: tx });
  };
  const sisi6 = m => [m, m, m, m, m, m];
  const baju = items[d.bajuId], celana = items[d.celanaId];
  if (baju) {
    const w = new THREE.MeshLambertMaterial({ color: baju.warna });
    c[6].material = [w, w, w, w, bahan(baju, "depan"), bahan(baju, "belakang")];
    c[1].material = sisi6(bahan(baju, "kanan")); c[4].material = sisi6(bahan(baju, "kiri"));
  }
  if (celana) { c[0].material = sisi6(bahan(celana, "kanan")); c[3].material = sisi6(bahan(celana, "kiri")); }
  const tinggi = d.tinggi || 1, berat = d.berat || 1, tanpa = d.tanpa || {};
  for (const m of c) { m.geometry.scale(berat, tinggi, berat); m.position.x *= berat; m.position.y *= tinggi; }
  c[7].visible = !tanpa.kepala;
  c[0].visible = !tanpa.kakiKanan; c[3].visible = !tanpa.kakiKiri;
  return g;
};

// MARKETPLACE DAN KUSTOMISASI
const pasar = el("div"), ekstra = el("div"), tab = el("div", "", "baris");
kanvas.after(tab); kisi.after(ekstra, pasar);
const harga = it => `${it.mata === "card" ? "🃏" : "⬡"} ${it.harga}`;
function pakaiItem(id) {
  const k = items[id].jenis + "Id";
  riwayat.push(pakai); ulang = [];
  pakai = { ...pakai, [k]: pakai[k] === id ? null : id };
  segarkan();
}
async function beli(id) {
  const it = items[id];
  if ((dompet[it.mata] || 0) < it.harga) return pesan("Saldo kurang");
  if (it.limited) {
    let dapat = false;
    for (let n = 0; n < 5 && !dapat; n++)
      dapat = (await db.ref(`item/${id}/slot/${n}`).transaction(v => v ? undefined : uid)).committed;
    if (!dapat) return pesan("Limited sudah habis");
  }
  const h = await ubahDompet(d => {
    if ((d[it.mata] || 0) < it.harga) return;
    d[it.mata] = (d[it.mata] || 0) - it.harga; return d;
  });
  if (!h.committed) return pesan("Saldo kurang");
  await akun("milik/" + id).set(true); pesan("Berhasil dibeli");
}
function kartuItem(id, teks, aksi) {
  const k = el("div"), img = el("img"), it = items[id];
  img.src = foto({ ...pakai, [it.jenis + "Id"]: id });
  k.append(img, el("p", it.nama), el("button", teks, "utama", aksi));
  return k;
}
function gambarEkstra() {
  const toko = mode === "toko";
  tampil2(barisTab, !toko); tampil2(kisi, !toko); tampil2(ekstra, !toko); tampil2(pasar, toko);
  tab.replaceChildren(...[["toko", "Marketplace"], ["kustom", "Kustomisasi"]].map(([m, t]) =>
    el("button", t, mode === m ? "utama" : "", () => { mode = m; gambarEkstra(); })));
  if (toko) {
    const jual = Object.keys(items).filter(id => id !== "_draf" &&
      (milik[id] || !items[id].limited || Object.keys(items[id].slot || {}).length < 5));
    pasar.className = "toko";
    pasar.replaceChildren(...jual.map(id => {
      const it = items[id];
      const k = kartuItem(id, milik[id] ? "Dimiliki" : harga(it), () => milik[id] ? pakaiItem(id) : beli(id));
      if (it.limited) k.append(el("small", `Limited E · sisa ${5 - Object.keys(it.slot || {}).length}`));
      return k;
    }));
    return;
  }
  const punya = el("div", "", "toko");
  punya.append(...Object.keys(milik).filter(id => items[id]).map(id =>
    kartuItem(id, pakai[items[id].jenis + "Id"] === id ? "Lepas" : "Pakai", () => pakaiItem(id))));
  const atur = (kunci, teks, min, max) => {
    const s = el("input"); s.type = "range"; s.min = min; s.max = max; s.step = .05; s.value = pakai[kunci] || 1;
    s.onchange = () => { riwayat.push(pakai); ulang = []; pakai = { ...pakai, [kunci]: +s.value }; segarkan(); };
    return [el("p", teks), s];
  };
  const copot = [["kepala", "Kepala"], ["kakiKiri", "Kaki kiri"], ["kakiKanan", "Kaki kanan"]].map(([k, t]) => {
    const t_ = pakai.tanpa || {};
    return el("button", `${t}: ${t_[k] ? "dicopot" : "ada"}`, "lebar", () => {
      riwayat.push(pakai); ulang = []; pakai = { ...pakai, tanpa: { ...t_, [k]: !t_[k] } }; segarkan();
    });
  });
  ekstra.replaceChildren(el("h3", "Item milikku"), punya,
    ...atur("tinggi", "Tinggi badan", .8, 1.2), ...atur("berat", "Berat badan", .8, 1.3), ...copot);
}
const tampil2 = (x, ya) => x.classList.toggle("sembunyi", !ya);
const segarkanLama = segarkan;
segarkan = () => { segarkanLama(); gambarEkstra(); };

// CREATE ITEM
function bukaEditor() {
  let jenis = "baju", sisi, aktif, lembar_, warnaDasar;
  const nama_ = el("input"), teks = el("input"), nilai = el("input"), warna = el("input");
  nama_.placeholder = "Nama item"; nama_.maxLength = 30; teks.placeholder = "Teks di baju"; teks.maxLength = 12;
  nilai.type = "number"; nilai.placeholder = "Harga"; warna.type = "color"; warna.value = "#e53935";
  const cat = el("div"); cat.id = "cat";
  const pilih = el("div", "", "baris"), lihat = el("img"), file = el("input");
  file.type = "file"; file.accept = "image/*";
  let mata = "roxut";
  const tMata = el("button", "Bayar pakai: ⬡ Roxut", "lebar", () => {
    mata = mata === "roxut" ? "card" : "roxut";
    tMata.textContent = "Bayar pakai: " + (mata === "card" ? "🃏 Card" : "⬡ Roxut");
  });
  const x = () => lembar_[aktif].getContext("2d");
  const isiWarna = c => { const k = c.getContext("2d"); k.fillStyle = warna.value; k.fillRect(0, 0, 128, 128); };
  const tunjuk = () => {
    cat.replaceChildren(lembar_[aktif]);
    pilih.replaceChildren(...sisi.map(s => el("button", s, s === aktif ? "utama" : "", () => { aktif = s; tunjuk(); })));
  };
  const mulai = j => {
    jenis = j; sisi = j === "baju" ? ["depan", "belakang", "kiri", "kanan"] : ["kiri", "kanan"];
    aktif = sisi[0]; lembar_ = {}; warnaDasar = warna.value;
    for (const s of sisi) {
      const c = lembar_[s] = document.createElement("canvas");
      c.width = c.height = 128; isiWarna(c);
      let lalu = null;
      const titik = e => {
        const r = c.getBoundingClientRect();
        return [(e.clientX - r.left) * 128 / r.width, (e.clientY - r.top) * 128 / r.height];
      };
      c.onpointerdown = e => { c.setPointerCapture(e.pointerId); lalu = titik(e); };
      c.onpointermove = e => {
        if (!lalu) return;
        const k = x(), p = titik(e);
        k.strokeStyle = warna.value; k.lineWidth = 6; k.lineCap = "round";
        k.beginPath(); k.moveTo(...lalu); k.lineTo(...p); k.stroke(); lalu = p;
      };
      c.onpointerup = c.onpointercancel = () => lalu = null;
    }
    tunjuk();
  };
  file.onchange = () => {
    if (!file.files[0]) return;
    const url = URL.createObjectURL(file.files[0]), i = new Image();
    i.onload = () => { x().drawImage(i, 24, 24, 80, 80); URL.revokeObjectURL(url); };
    i.src = url;
  };
  const pratinjau = () => {
    items._draf = { jenis, warna: warnaDasar, t: lembar_ };
    for (const k in fotoCache) delete fotoCache[k];
    lihat.src = foto({ ...pakai, [jenis + "Id"]: "_draf" }); lihat.width = 144;
    delete items._draf;
  };
  const publish = async () => {
    const n = nama_.value.trim(), h = Math.floor(+nilai.value);
    if (!n || !(h >= 0 && h <= 1e7) || nilai.value === "") return pesan("Isi nama dan harga");
    const t = {};
    for (const s of sisi) t[s] = lembar_[s].toDataURL("image/jpeg", .7);
    const r = db.ref("item").push();
    await r.set({ nama: n, jenis, pembuat: uid, harga: h, mata, warna: warnaDasar, t,
      limited: h >= (mata === "card" ? 100000 : 10000) });
    await akun("milik/" + r.key).set(true);
    pesan("Item terbit!"); tampil("lembar", false);
  };
  buka(el("h2", "🛠️ Create Item"),
    el("button", "Bikin baju", "lebar", () => mulai("baju")), el("button", "Bikin celana", "lebar", () => mulai("celana")),
    pilih, cat, el("p", "Gambar pakai jari di kotak"), warna,
    el("button", "Warnai semua sisi", "lebar", () => { warnaDasar = warna.value; sisi.forEach(s => isiWarna(lembar_[s])); }),
    el("button", "✖ Tanda X", "lebar", () => {
      const k = x(); k.strokeStyle = warna.value; k.lineWidth = 12; k.beginPath();
      k.moveTo(30, 30); k.lineTo(98, 98); k.moveTo(98, 30); k.lineTo(30, 98); k.stroke();
    }),
    teks, el("button", "Tempel teks", "lebar", () => {
      const k = x(); k.fillStyle = warna.value; k.font = "bold 24px sans-serif"; k.textAlign = "center";
      k.fillText(teks.value, 64, 72, 120);
    }),
    el("p", "Tempel gambar dari galeri"), file,
    el("button", "👁 Lihat di avatar", "lebar", pratinjau), lihat,
    nama_, nilai, tMata, el("button", "Publish", "utama lebar", () => publish().catch(salah)));
  mulai("baju");
}
[...$("laci").querySelectorAll("button")].find(b => b.textContent.includes("Create Item")).onclick = bukaEditor;

// HADIAH (khusus Plus)
const profilHadiahLama = bukaProfil;
bukaProfil = id => {
  profilHadiahLama(id);
  if (!aktifPlus(saya)) return;
  $("isi").append(el("button", "🎁 Kirim hadiah", "lebar", () => {
    const j = el("input"); j.type = "number"; j.placeholder = "Jumlah";
    const kirim = async m => {
      const n = Math.floor(+j.value);
      if (!(n > 0 && n <= 100000)) return pesan("Jumlah 1-100000");
      const h = await ubahDompet(d => { if ((d[m] || 0) < n) return; d[m] -= n; return d; });
      if (!h.committed) return pesan("Saldo kurang");
      await db.ref("hadiah/" + id).push({ d: uid, m, n });
      await kirimKabar(id, `@${nama} mengirim ${n} ${m === "card" ? "Card" : "Roxut"}`);
      pesan("Terkirim");
    };
    buka(el("h2", "🎁 Hadiah"), j, el("button", "Kirim Card", "utama lebar", () => kirim("card").catch(salah)),
      el("button", "Kirim Roxut", "utama lebar", () => kirim("roxut").catch(salah)));
  }));
};

// MULAI
auth.onAuthStateChanged(u => {
  if (!u) return;
  uid = u.uid;
  db.ref("item").on("value", async s => {
    const data = s.val() || {};
    await Promise.all(Object.values(data).flatMap(it => Object.values(it.t || {}).map(muat)));
    items = data;
    for (const k in fotoCache) delete fotoCache[k];
    segarkan(); gambarTeman(); pasangFoto(fotoSaya, saya.avatar); pasangFoto(tombolNav.firstChild, saya.avatar);
  }, salah);
  akun("milik").on("value", s => { milik = s.val() || {}; gambarEkstra(); });
  db.ref("hadiah/" + uid).on("child_added", async s => {
    const { m, n } = s.val();
    await s.ref.remove();
    if ((m === "card" || m === "roxut") && n > 0) ubahDompet(d => { d[m] = (d[m] || 0) + n; return d; });
  });
});
