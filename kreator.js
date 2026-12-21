// SIMPAN OTOMATIS
const simpanAvatar = () => db.ref("profil/" + uid + "/avatar").set(pakai).then(() => pesan("Avatar tersimpan")).catch(salah);
const pakaiAsli = pakaiItem;
pakaiItem = id => {
  if (items[id].jenis === "emote") return pilihSlot(id);
  pakaiAsli(id); simpanAvatar();
};

// SLOT EMOTE
function isiSlot(n, id) {
  riwayat.push(pakai); ulang = [];
  pakai = { ...pakai, emote: { ...pakai.emote, ["s" + n]: id } };
  tampil("lembar", false); segarkan(); simpanAvatar();
}
function pilihSlot(id) {
  buka(el("h2", "Pasang di slot mana?"), ...[1, 2, 3].map(n =>
    el("button", "Slot " + n, "utama lebar", () => isiSlot(n, id))));
}
const ekstraStudio = gambarEkstra;
gambarEkstra = () => {
  ekstraStudio();
  if (mode === "toko") return;
  const emoteku = Object.keys(milik).filter(id => items[id] && items[id].jenis === "emote");
  ekstra.append(el("h3", "Emote (3 slot)"), ...[1, 2, 3].map(n => {
    const it = items[pakai.emote && pakai.emote["s" + n]];
    return el("button", `Slot ${n}: ${it ? it.nama : "bawaan"}`, "lebar", () =>
      buka(el("h2", "Isi slot " + n),
        ...emoteku.map(id => el("button", items[id].nama, "lebar", () => isiSlot(n, id))),
        el("button", "Pakai bawaan", "lebar", () => isiSlot(n, null))));
  }));
};

// EMOTE BUATAN DI DALAM GAME
const rigStudio = rig;
rig = data => { const k = rigStudio(data); k.emote = (data && data.emote) || {}; return k; };
const gerakStudio = gerak;
gerak = (k, t, d) => {
  gerakStudio(k, t, d);
  const it = d.e && items[k.emote && k.emote["s" + d.e]];
  if (it && it.frames && !d.j && !d.u && !d.m) {
    k.b.position.y = 0; k.b.rotation.y = 0; pose(k, it.frames, t);
  }
};
new MutationObserver(() => {
  const t = $("emo");
  if (!t || t.dataset.siap) return;
  t.dataset.siap = 1;
  t.addEventListener("click", () => [...$("panel").querySelectorAll("button")].forEach((b, i) => {
    const it = items[saya.avatar && saya.avatar.emote && saya.avatar.emote["s" + (i + 1)]];
    if (it) b.textContent = "🕺 " + it.nama;
  }));
}).observe(document.body, { childList: true });

// FOTO DAN FILTER EMOTE
const fotoStudio = fotoItem;
fotoItem = id => {
  if (items[id].jenis !== "emote") return fotoStudio(id);
  if (!fotoCache["item" + id]) {
    const k = rig(AWAL); pose(k, items[id].frames, 250); fotoCache["item" + id] = potret(k.g); buang(k.g);
  }
  return fotoCache["item" + id];
};
const saringStudio = saring;
saring = () => {
  saringStudio();
  tipe.append(el("button", "emote", jenisCari === "emote" ? "utama" : "", () => { jenisCari = "emote"; saring(); }));
};
kotakCari.oninput = () => saring();

// FORM JUAL (baru atau edit)
formJual = (ambil, id) => {
  const lama = items[id], n = el("input"), h = el("input");
  let mata = (lama && lama.mata) || "roxut";
  n.placeholder = "Nama item"; n.maxLength = 30; h.type = "number"; h.placeholder = "Harga";
  if (lama) { n.value = lama.nama; h.value = lama.harga; }
  const tulis = () => "Bayar pakai: " + (mata === "card" ? "🃏 Card" : "⬡ Roxut");
  const m = el("button", tulis(), "lebar", () => { mata = mata === "roxut" ? "card" : "roxut"; m.textContent = tulis(); });
  return [n, h, m, el("button", id ? "💾 Simpan" : "Publish", "utama lebar", async () => {
    const nama_ = n.value.trim(), harga_ = Math.floor(+h.value);
    if (!nama_ || h.value === "" || !(harga_ >= 0 && harga_ <= 1e7)) return pesan("Isi nama dan harga");
    const isi = ambil();
    if (!isi) return;
    const data = { ...isi, nama: nama_, harga: harga_, mata, limited: harga_ >= (mata === "card" ? 100000 : 10000) };
    try {
      if (id) await db.ref("item/" + id).update(data);
      else {
        const r = db.ref("item").push();
        await r.set({ ...data, pembuat: uid, warna: "#888888" });
        await akun("milik/" + r.key).set(true);
      }
      pesan(id ? "Item diperbarui" : "Item terbit!"); tampil("lembar", false);
    } catch (e) { salah(e); }
  })];
};

// ANIMASI JALAN DAN EMOTE
bukaAnim = (jenis = "animasi", id) => {
  const kosong = () => Object.fromEntries(Object.keys(SENDI).map(s => [s, [0, 0]]));
  const frames = items[id] ? JSON.parse(JSON.stringify(items[id].frames)) : [kosong()];
  let f = 0, s = "kakiKanan", main = false;
  const lihat = el("img"), atur = el("div"), k = rig(pakai);
  lihat.width = 240;
  const segar = () => {
    pose(k, main ? frames : [frames[f]], main ? performance.now() : 0);
    lihat.src = potret(k.g, .7);
  };
  const panel = () => {
    atur.replaceChildren(
      el("p", "Frame"), ...frames.map((_, i) => el("button", i + 1, i === f ? "utama" : "", () => { f = i; panel(); })),
      el("button", "+ Frame", "", () => {
        if (frames.length < 8) f = frames.push(JSON.parse(JSON.stringify(frames[f]))) - 1;
        panel();
      }),
      el("button", "− Frame", "", () => {
        if (frames.length > 1) { frames.splice(f, 1); f = 0; }
        panel();
      }),
      el("p", "Bagian tubuh"), ...Object.keys(SENDI).map(x => el("button", x, x === s ? "utama" : "", () => { s = x; panel(); })),
      ...geser("Maju / mundur", frames[f][s][0], -1.6, 1.6, v => { frames[f][s][0] = v; segar(); }),
      ...geser("Ke samping", frames[f][s][1], -2.8, 2.8, v => { frames[f][s][1] = v; segar(); }));
    segar();
  };
  buka(el("h2", jenis === "emote" ? "💃 Emote" : "🚶 Animasi jalan"), lihat,
    el("button", "▶ / ⏸ Putar", "lebar", () => { main = !main; segar(); }), atur,
    ...formJual(() => {
      const beda = x => frames.some(fr => String(fr[x]) !== String(frames[0][x]));
      if (frames.length < 2) return void pesan("Minimal 2 frame");
      if (jenis === "animasi" && !(beda("kakiKanan") && beda("kakiKiri"))) return void pesan("Kedua kaki harus bergerak");
      if (jenis === "emote" && !Object.keys(SENDI).some(beda)) return void pesan("Belum ada gerakan");
      return { jenis, frames };
    }, id));
  panel();
  const jam = setInterval(() => {
    if (!lihat.isConnected || $("lembar").classList.contains("sembunyi")) { clearInterval(jam); return buang(k.g); }
    if (main) segar();
  }, 120);
};

// NAMA PEMBUAT, EDIT, HAPUS
const namaCache = {};
const namaPembuat = u => namaCache[u] || (namaCache[u] = db.ref("profil/" + u + "/username").get().then(s => s.val()));
function editItem(id) {
  const it = items[id];
  if (it.jenis === "animasi" || it.jenis === "emote") return bukaAnim(it.jenis, id);
  buka(el("h2", "✏️ Edit " + it.nama), ...formJual(() => ({}), id));
}
function hapusItem(id) {
  buka(el("h2", "Yakin hapus?"), el("p", `"${items[id].nama}" akan hilang dari semua pemain.`, "kosong"),
    el("button", "Batal", "utama lebar", () => tampil("lembar", false)),
    el("button", "🗑️ Ya, hapus", "lebar", async () => {
      const kunci = items[id].jenis + "Id";
      try {
        await db.ref("item/" + id).remove();
        await akun("milik/" + id).remove();
        if (pakai[kunci] === id) { pakai = { ...pakai, [kunci]: null }; simpanAvatar(); }
        tampil("lembar", false); pesan("Item dihapus");
      } catch (e) { salah(e); }
    }));
}
const kartuStudio = kartuItem;
kartuItem = (id, teks, aksi) => {
  const k = kartuStudio(id, teks, aksi), oleh = el("small", "oleh ...");
  k.querySelector("p").after(oleh);
  namaPembuat(items[id].pembuat).then(n => oleh.textContent = "oleh @" + n);
  if (items[id].pembuat === uid)
    k.append(el("button", "✏️ Edit", "", () => editItem(id)), el("button", "🗑️ Hapus", "", () => hapusItem(id)));
  return k;
};

// MENU CREATE ITEM
[...$("laci").querySelectorAll("button")].find(b => b.textContent.includes("Create Item")).onclick = () =>
  buka(el("h2", "🛠️ Create Item"), el("button", "👕 Baju / celana", "lebar", bukaEditor),
    el("button", "🎩 Aksesoris", "lebar", bukaAks),
    el("button", "🚶 Animasi jalan", "lebar", () => bukaAnim("animasi")),
    el("button", "💃 Emote", "lebar", () => bukaAnim("emote")));
