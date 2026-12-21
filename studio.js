// POTRET UTUH
function potret(obj, sudut = 0) {
  obj.rotation.y = sudut; adeganFoto.add(obj); obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  kameraFoto.position.set(c.x, c.y, c.z + Math.max(s.x, s.y, 1) * 1.25 / .536 + s.z / 2);
  kameraFoto.lookAt(c);
  mesinFoto.render(adeganFoto, kameraFoto);
  adeganFoto.remove(obj);
  return mesinFoto.domElement.toDataURL();
}
foto = data => {
  const d = { ...AWAL, ...data }, kunci = JSON.stringify(d);
  if (!fotoCache[kunci]) { const k = buatKarakter(d); fotoCache[kunci] = potret(k); buang(k); }
  return fotoCache[kunci];
};
kamera.position.set(0, 3.8, 17); kamera.lookAt(0, 3.6, 0);

// AKSESORIS DI BADAN
const BENTUK = {
  kotak: () => new THREE.BoxGeometry(1, 1, 1), bola: () => new THREE.SphereGeometry(.5, 16, 12),
  segitiga: () => new THREE.ConeGeometry(.6, 1, 4), tabung: () => new THREE.CylinderGeometry(.5, .5, 1, 16)
};
function rakit(it) {
  const g = new THREE.Group();
  for (const p of it.parts || []) {
    const src = p.g && it.t && it.t[p.g], img = typeof src === "string" ? siap[src] : src;
    const mat = new THREE.MeshLambertMaterial({ color: img ? "#ffffff" : p.w });
    if (img) { mat.map = new THREE.Texture(img); mat.map.needsUpdate = true; }
    const m = new THREE.Mesh(BENTUK[p.b](), mat);
    m.position.set(p.x, p.y, p.z); m.scale.set(p.sl, p.st, p.sb); m.rotation.z = p.r;
    g.add(m);
  }
  return g;
}
const karakterItem = buatKarakter;
buatKarakter = data => {
  const g = karakterItem(data), d = data || {}, c = g.children, it = items[d.aksesorisId];
  c[3].visible = true; // kaki kiri tidak bisa dicopot
  if (it) {
    const a = rakit(it), tg = d.tinggi || 1, br = d.berat || 1;
    a.scale.set(br, tg, br);
    const [induk, y, z] = { kepala: [7, .65, 0], muka: [7, 0, .65], perut: [6, 0, .55],
      punggung: [6, 0, -.55], tangan: [1, -1, .5] }[it.tempel] || [7, .65, 0];
    a.position.set(0, y * tg, z * br); c[induk].add(a);
  }
  return g;
};

// ANIMASI JALAN
const SENDI = { kakiKanan: k => k.kaki[0], kakiKiri: k => k.kaki[1], tanganKanan: k => k.tangan[0],
  tanganKiri: k => k.tangan[1], kepala: k => k.b.children[1], badan: k => k.b };
function pose(k, frames, waktu) {
  const f = waktu / 250, n = frames.length, a = frames[Math.floor(f) % n], b = frames[(Math.floor(f) + 1) % n], u = f % 1;
  for (const s in SENDI) {
    const p = SENDI[s](k);
    p.rotation.x = a[s][0] + (b[s][0] - a[s][0]) * u;
    p.rotation.z = a[s][1] + (b[s][1] - a[s][1]) * u;
  }
}
const rigAsli = rig;
rig = data => { const k = rigAsli(data); k.animId = data && data.animasiId; return k; };
const gerakAsli = gerak;
gerak = (k, t, d) => {
  k.b.children[1].rotation.set(0, 0, 0);
  gerakAsli(k, t, d);
  const it = items[k.animId];
  if (it && it.frames && d.j && !d.u && !d.m) { b0(k); pose(k, it.frames, t); }
};
const b0 = k => k.b.position.y = 0;

// MARKETPLACE: FOTO ITEM, CARI, FILTER
function fotoItem(id) {
  const it = items[id], kunci = "item" + id;
  if (fotoCache[kunci]) return fotoCache[kunci];
  let obj;
  if (it.jenis === "aksesoris") obj = rakit(it);
  else if (it.jenis === "animasi") {
    const k = rig(AWAL); pose(k, it.frames, 250); obj = k.g;
  } else {
    obj = buatKarakter({ [it.jenis + "Id"]: id });
    const pakaiBagian = (it.jenis === "baju" ? [1, 4, 6] : [0, 3]).map(i => obj.children[i]);
    [...obj.children].forEach(m => { if (!pakaiBagian.includes(m)) obj.remove(m); });
  }
  return fotoCache[kunci] = potret(obj, it.jenis === "animasi" ? .7 : 0);
}
kartuItem = (id, teks, aksi) => {
  const k = el("div"), img = el("img");
  k.dataset.id = id; img.src = fotoItem(id);
  k.append(img, el("p", items[id].nama), el("button", teks, "utama", aksi));
  return k;
};
let jenisCari = "semua";
const saringan = el("div"), kotakCari = el("input"), tipe = el("div", "", "baris");
kotakCari.placeholder = "🔍 Cari item";
saringan.append(kotakCari, tipe, el("button", "🎲 Acak", "lebar", () =>
  pasar.append(...[...pasar.children].sort(() => Math.random() - .5))));
pasar.before(saringan);
function saring() {
  const q = kotakCari.value.trim().toLowerCase();
  for (const k of pasar.children) {
    const it = items[k.dataset.id];
    tampil2(k, it && (jenisCari === "semua" || it.jenis === jenisCari) && it.nama.toLowerCase().includes(q));
  }
  tipe.replaceChildren(...["semua", "baju", "celana", "aksesoris", "animasi"].map(j =>
    el("button", j, j === jenisCari ? "utama" : "", () => { jenisCari = j; saring(); })));
}
kotakCari.oninput = saring;
const ekstraAsli = gambarEkstra;
gambarEkstra = () => {
  ekstraAsli();
  tampil2(saringan, mode === "toko");
  if (mode === "toko") return saring();
  ekstra.querySelectorAll("button").forEach(b => { if (b.textContent.startsWith("Kaki kiri")) b.remove(); });
  ekstra.querySelectorAll("input[type=range]").forEach((r, i) => {
    r.min = .6; r.max = i ? 1.8 : 1.5; r.value = pakai[i ? "berat" : "tinggi"] || 1;
  });
};

// PEMBUAT DAPAT BAYARAN
const beliAsli = beli;
beli = async id => {
  const it = items[id], sudah = milik[id];
  await beliAsli(id);
  if (!sudah && it.harga > 0 && it.pembuat !== uid && (await akun("milik/" + id).get()).exists())
    await db.ref("upah/" + it.pembuat).push({ d: uid, item: id, n: it.harga, m: it.mata });
};

// FORM UMUM
function geser(teks, nilai, min, max, ubah) {
  const s = el("input"); s.type = "range"; s.min = min; s.max = max; s.step = .05; s.value = nilai;
  s.oninput = () => ubah(+s.value);
  return [el("p", teks), s];
}
function formJual(ambil) {
  const n = el("input"), h = el("input"); let mata = "roxut";
  n.placeholder = "Nama item"; n.maxLength = 30; h.type = "number"; h.placeholder = "Harga";
  const m = el("button", "Bayar pakai: ⬡ Roxut", "lebar", () => {
    mata = mata === "roxut" ? "card" : "roxut";
    m.textContent = "Bayar pakai: " + (mata === "card" ? "🃏 Card" : "⬡ Roxut");
  });
  return [n, h, m, el("button", "Publish", "utama lebar", async () => {
    const nama_ = n.value.trim(), harga_ = Math.floor(+h.value);
    if (!nama_ || h.value === "" || !(harga_ >= 0 && harga_ <= 1e7)) return pesan("Isi nama dan harga");
    const isi = ambil();
    if (!isi) return;
    const r = db.ref("item").push();
    await r.set({ ...isi, nama: nama_, harga: harga_, mata, pembuat: uid, warna: "#888888",
      limited: harga_ >= (mata === "card" ? 100000 : 10000) });
    await akun("milik/" + r.key).set(true);
    pesan("Item terbit!"); tampil("lembar", false);
  })];
}

// BIKIN AKSESORIS
function bukaAks() {
  const parts = [], t = {}; let aktif = -1, tempel = "kepala", sudut = 0;
  const lihat = el("img"), atur = el("div"), cat = el("canvas"), warna = el("input"), file = el("input");
  lihat.width = 240; cat.width = cat.height = 64; cat.style.cssText = "width:180px;display:block;touch-action:none;background:#fff";
  warna.type = "color"; warna.value = "#35d07f"; file.type = "file"; file.accept = "image/*";
  const x = cat.getContext("2d");
  const segar = () => {
    items._draf = { parts, t, tempel };
    const k = buatKarakter({ ...pakai, aksesorisId: "_draf" });
    lihat.src = potret(k, sudut); buang(k); delete items._draf;
  };
  const panel = () => {
    const p = parts[aktif];
    atur.replaceChildren(...parts.map((q, i) => el("button", `${i + 1}. ${q.b}`, i === aktif ? "utama" : "",
      () => { aktif = i; panel(); })));
    if (p) for (const [k, teks, min, max] of [["sl", "Lebar", .2, 2], ["st", "Tinggi", .2, 2], ["sb", "Tebal", .2, 2],
      ["x", "Kiri / kanan", -1.5, 1.5], ["y", "Bawah / atas", -1.5, 1.5], ["z", "Belakang / depan", -1.5, 1.5], ["r", "Putar", -3.14, 3.14]])
      atur.append(...geser(teks, p[k], min, max, v => { p[k] = v; segar(); }));
    segar();
  };
  let lalu = false;
  const titik = e => { const r = cat.getBoundingClientRect(); return [(e.clientX - r.left) * 64 / r.width, (e.clientY - r.top) * 64 / r.height]; };
  cat.onpointerdown = e => { cat.setPointerCapture(e.pointerId); lalu = titik(e); };
  cat.onpointermove = e => {
    if (!lalu) return;
    const p = titik(e); x.strokeStyle = warna.value; x.lineWidth = 4; x.lineCap = "round";
    x.beginPath(); x.moveTo(...lalu); x.lineTo(...p); x.stroke(); lalu = p;
  };
  cat.onpointerup = () => lalu = false;
  file.onchange = () => {
    const i = new Image(); i.onload = () => x.drawImage(i, 0, 0, 64, 64);
    if (file.files[0]) i.src = URL.createObjectURL(file.files[0]);
  };
  buka(el("h2", "🎩 Bikin aksesoris"), lihat, el("button", "↻ Putar tampilan", "lebar", () => { sudut += .8; segar(); }),
    el("p", "Tambah part (maks. 12)"), ...Object.keys(BENTUK).map(b => el("button", "+ " + b, "", () => {
      if (parts.length >= 12) return pesan("Maksimal 12 part");
      aktif = parts.push({ b, w: warna.value, x: 0, y: 0, z: 0, sl: 1, st: 1, sb: 1, r: 0 }) - 1; panel();
    })), atur, el("p", "Warna"), warna,
    el("button", "Warnai part terpilih", "lebar", () => {
      const p = parts[aktif]; if (p) { p.w = warna.value; delete p.g; segar(); }
    }),
    el("button", "Hapus part terpilih", "lebar", () => { parts.splice(aktif, 1); aktif = parts.length - 1; panel(); }),
    el("p", "Gambar di kotak atau pilih dari galeri"), cat, file,
    el("button", "Tempel gambar ke part", "lebar", () => {
      const p = parts[aktif]; if (!p) return;
      p.g = "p" + aktif + Date.now(); const c = el("canvas"); c.width = c.height = 64;
      const y = c.getContext("2d"); y.fillStyle = p.w; y.fillRect(0, 0, 64, 64); y.drawImage(cat, 0, 0);
      t[p.g] = c; segar();
    }),
    el("p", "Tempel aksesoris di"), ...["kepala", "muka", "perut", "punggung", "tangan"].map(n =>
      el("button", n, "", () => { tempel = n; segar(); })),
    ...formJual(() => {
      if (!parts.length) return void pesan("Tambah part dulu");
      const gambar = {};
      for (const p of parts) if (p.g) gambar[p.g] = t[p.g].toDataURL();
      return { jenis: "aksesoris", parts, t: gambar, tempel };
    }));
  panel();
}

// BIKIN ANIMASI
function bukaAnim() {
  const kosong = () => Object.fromEntries(Object.keys(SENDI).map(s => [s, [0, 0]]));
  const frames = [kosong()]; let f = 0, s = "kakiKanan", main = false;
  const lihat = el("img"), atur = el("div"), k = rig(pakai);
  lihat.width = 240;
  const segar = () => { pose(k, main ? frames : [frames[f]], main ? performance.now() : 0); lihat.src = potret(k.g, .9); };
  const panel = () => {
    atur.replaceChildren(
      el("p", "Frame"), ...frames.map((_, i) => el("button", i + 1, i === f ? "utama" : "", () => { f = i; panel(); })),
      el("button", "+ Frame", "", () => {
        if (frames.length < 8) f = frames.push(JSON.parse(JSON.stringify(frames[f]))) - 1;
        panel();
      }),
      el("p", "Bagian tubuh"), ...Object.keys(SENDI).map(n => el("button", n, n === s ? "utama" : "", () => { s = n; panel(); })),
      ...geser("Maju / mundur", frames[f][s][0], -1.6, 1.6, v => { frames[f][s][0] = v; segar(); }),
      ...geser("Ke samping", frames[f][s][1], -2.8, 2.8, v => { frames[f][s][1] = v; segar(); }));
    segar();
  };
  buka(el("h2", "🕺 Bikin animasi jalan"), lihat, el("button", "▶ / ⏸ Putar", "lebar", () => { main = !main; segar(); }), atur,
    ...formJual(() => {
      const gerakKaki = n => frames.some(x => x[n][0] !== frames[0][n][0] || x[n][1] !== frames[0][n][1]);
      if (frames.length < 2 || !gerakKaki("kakiKanan") || !gerakKaki("kakiKiri"))
        return void pesan("Minimal 2 frame dan kedua kaki harus bergerak");
      return { jenis: "animasi", frames };
    }));
  panel();
  const jam = setInterval(() => {
    if (!lihat.isConnected || $("lembar").classList.contains("sembunyi")) { clearInterval(jam); return buang(k.g); }
    if (main) segar();
  }, 120);
}

// MENU CREATE ITEM
[...$("laci").querySelectorAll("button")].find(b => b.textContent.includes("Create Item")).onclick = () =>
  buka(el("h2", "🛠️ Create Item"), el("button", "👕 Baju / celana", "lebar", bukaEditor),
    el("button", "🎩 Aksesoris", "lebar", bukaAks), el("button", "🕺 Animasi jalan", "lebar", bukaAnim));

// TERIMA BAYARAN
auth.onAuthStateChanged(u => {
  if (!u) return;
  db.ref("upah/" + u.uid).on("child_added", async snap => {
    const { n, m, item } = snap.val();
    await snap.ref.remove();
    if (n > 0 && (m === "roxut" || m === "card")) {
      await ubahDompet(d => { d[m] = (d[m] || 0) + n; return d; });
      kirimKabar(u.uid, `Item "${(items[item] || {}).nama || ""}" terjual: +${n} ${m}`);
    }
  });
});
