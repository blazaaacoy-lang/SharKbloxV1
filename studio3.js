// PUBLISH
const kecil = (file, w, h) => new Promise(ok => {
  const i = new Image();
  i.onload = () => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(i, 0, 0, w, h); ok(c.toDataURL("image/jpeg", .7)); URL.revokeObjectURL(i.src);
  };
  i.src = URL.createObjectURL(file);
});
async function formPublish(id) {
  const proyek = (await akun("proyek/" + id).get()).val(), lama = (await db.ref("peta/" + id).get()).val() || {};
  const setelan = (await akun("setelan/" + id).get()).val() || {};
  const n = el("input"), bio = el("input"), maks = el("input"), th = el("input"), ik = el("input");
  n.value = lama.nama || proyek.nama; n.maxLength = 30;
  bio.value = lama.bio || ""; bio.placeholder = "Bio game"; bio.maxLength = 150;
  maks.type = "number"; maks.value = lama.maks || 10;
  th.type = ik.type = "file"; th.accept = ik.accept = "image/*";
  buka(el("h2", "🚀 Publish"), n, bio, el("p", "Maks. pemain per server (1-20)"), maks,
    el("p", "Thumbnail"), th, el("p", "Ikon game"), ik,
    el("button", lama.nama ? "Update game" : "Publish", "utama lebar", async () => {
      try {
        await db.ref("peta/" + id).set({
          pembuat: uid, oleh: nama, nama: n.value.trim() || "Game", bio: bio.value.trim(),
          maks: Math.max(1, Math.min(20, Math.floor(+maks.value) || 10)),
          thumb: th.files[0] ? await kecil(th.files[0], 320, 180) : lama.thumb || "",
          ikon: ik.files[0] ? await kecil(ik.files[0], 96, 96) : lama.ikon || "",
          parts: proyek.parts || [], setelan, w: Date.now()
        });
        pesan("Game terbit!"); tampil("lembar", false);
      } catch (e) { salah(e); }
    }),
    ...(lama.nama ? [el("button", "Hapus dari publik", "lebar", () => buka(el("h2", "Yakin hapus game ini?"),
      el("button", "Batal", "utama lebar", () => formPublish(id)),
      el("button", "Ya, hapus", "lebar", () => db.ref("peta/" + id).remove().then(() => tampil("lembar", false)).catch(salah))))] : []));
}
$("keluar").before(el("button", "🚀 Publish game", "lebar", async () => {
  const d = (await akun("proyek").get()).val() || {};
  buka(el("h2", "Pilih map"), ...Object.entries(d).map(([id, p]) => el("button", p.nama, "lebar", () => formPublish(id))));
}));

// DAFTAR GAME
const wadah = ["beranda", "teratas"].map(h => { const w = el("div"); $(h).append(w); return w; });
function gambarGame(semua) {
  wadah.forEach(w => w.replaceChildren(...Object.entries(semua).map(([id, p]) => {
    const k = el("div", "", "", () => detailPeta(id, p)), img = el("img");
    img.src = p.thumb || p.ikon; img.style.cssText = "width:100%;border-radius:14px;margin-top:12px";
    if (img.getAttribute("src")) k.append(img);
    k.append(el("h3", p.nama), el("small", "oleh @" + p.oleh));
    return k;
  })));
}
async function detailPeta(id, p) {
  const n = (await db.ref("dunia/peta_" + id).get()).numChildren(), ikon = el("img");
  ikon.src = p.ikon; ikon.width = 96;
  buka(...(p.ikon ? [ikon] : []), el("h2", p.nama), el("p", "oleh @" + p.oleh), el("p", p.bio, "kosong"),
    el("p", `${n} dari maks. ${p.maks} pemain`), el("button", "▶ Main", "utama lebar", () => mainkan(id, p)),
    el("button", "🚩 Lapor game", "lebar", () => lembarLapor({ jenis: "game", id: p.pembuat, label: p.nama })),
    ...(p.pembuat === uid ? [el("button", "✏️ Edit info / update", "lebar", () => formPublish(id))] : []),
    ...(akuOwner() ? [el("button", "👑 Hapus game", "lebar", () => db.ref("peta/" + id).remove().then(() => tampil("lembar", false)).catch(salah))] : []));
}

// MAIN GAME PUBLIK
async function mainkan(id, p) {
  if ($("bengkel") || $("arena")) return;
  const ruangP = db.ref("dunia/peta_" + id), ada = (await ruangP.get()).val() || {};
  if (!ada[uid] && Object.keys(ada).length >= p.maks) return pesan("Server penuh");
  tampil("lembar", false);
  const set = p.setelan || {}, parts = p.parts || [];
  const akar = el("div"); akar.id = "bengkel";
  const mesinP = new THREE.WebGLRenderer({ antialias: true }), kv = mesinP.domElement;
  const dunia = adeganBaru(); dunia.background = new THREE.Color(set.langit || "#8fd3ff");
  const kam = new THREE.PerspectiveCamera(60, 1, .1, 800);
  if (!set.void) {
    const alas = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 200), new THREE.MeshLambertMaterial({ color: "#5aa95a" }));
    alas.position.y = -.5; dunia.add(alas);
  }
  for (const d of parts) {
    const m = new THREE.Mesh(geoPart(d.b), new THREE.MeshLambertMaterial({ color: d.w }));
    m.position.set(d.x, d.y, d.z); m.scale.set(d.sx, d.sy, d.sz); m.rotation.set(d.rx, d.ry, d.rz); dunia.add(m);
  }
  const stik = el("div"); stik.id = "stik"; stik.append(el("i"));
  const tLompat = el("button", "⬆"); tLompat.id = "lompat";
  const tKeluar = el("button", "✕"); tKeluar.style.cssText = "left:10px;top:10px";
  akar.append(kv, stik, tLompat, tKeluar); document.body.append(akar);

  const atasY = d => d.y + d.sy / 2;
  const kena = (x, z, d) => Math.abs(x - d.x) < d.sx / 2 + .7 && Math.abs(z - d.z) < d.sz / 2 + .7;
  const lantai = (x, z, y) => Math.max(0, ...parts.filter(d => d.cc && kena(x, z, d) && y >= atasY(d) - .8).map(atasY));
  const boleh = (x, z, y) => !parts.some(d => d.cc && kena(x, z, d) && y < atasY(d) - .8 && y + 4.8 > d.y - d.sy / 2);
  const aku = rig(saya.avatar), pos_ = aku.g.position, sp = parts.find(d => d.b === "spawn");
  const respawn = () => pos_.set(sp ? sp.x : 0, sp ? atasY(sp) : 0, sp ? sp.z : 0);
  respawn(); dunia.add(aku.g);
  let jx = 0, jy = 0, vy = 0, yaw = 0, xGeser = null, pusat = null, miring = false, kirim = 0, lalu = performance.now(), frame;

  const ukur = () => {
    miring = innerHeight > innerWidth;
    const w = miring ? innerHeight : innerWidth, h = miring ? innerWidth : innerHeight;
    akar.style.width = w + "px"; akar.style.height = h + "px";
    akar.style.transform = miring ? `translate(${innerWidth}px,0) rotate(90deg)` : "none";
    mesinP.setSize(w, h); kam.aspect = w / h; kam.updateProjectionMatrix();
  };
  addEventListener("resize", ukur); ukur();
  const titik = e => miring ? [e.clientY, -e.clientX] : [e.clientX, e.clientY];
  stik.onpointerdown = e => { stik.setPointerCapture(e.pointerId); pusat = titik(e); };
  stik.onpointermove = e => {
    if (!pusat) return;
    const [x, y] = titik(e);
    let dx = x - pusat[0], dy = y - pusat[1];
    const n = Math.max(1, Math.hypot(dx, dy) / 40);
    dx /= n; dy /= n; jx = dx / 40; jy = dy / 40;
    stik.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  };
  stik.onpointerup = stik.onpointercancel = () => { pusat = null; jx = jy = 0; stik.firstChild.style.transform = ""; };
  kv.onpointerdown = e => xGeser = titik(e)[0];
  kv.onpointermove = e => { if (xGeser === null) return; const x = titik(e)[0]; yaw -= (x - xGeser) * .008; xGeser = x; };
  kv.onpointerup = kv.onpointercancel = () => xGeser = null;
  tLompat.onpointerdown = () => { if (pos_.y <= lantai(pos_.x, pos_.z, pos_.y) + .1) vy = 17; };

  const lain = {};
  const dengar = ruangP.on("value", s => {
    const data = s.val() || {};
    for (const k in lain) if (!data[k]) { dunia.remove(lain[k].g); buang(lain[k].b); delete lain[k]; }
    for (const k in data) {
      if (k === uid || typeof data[k].x !== "number") continue;
      if (!lain[k]) { const r = lain[k] = rig(data[k].a); r.g.add(tulisan(String(data[k].n || "?"))); dunia.add(r.g); }
      lain[k].d = data[k];
    }
  }, salah);
  const nodeku = ruangP.child(uid); nodeku.onDisconnect().remove();

  (function jalan(t = performance.now()) {
    frame = requestAnimationFrame(jalan);
    const dt = Math.min((t - lalu) / 1000, .05); lalu = t;
    const c = Math.cos(yaw), s = Math.sin(yaw), vx = (c * jx + s * jy) * 12, vz = (-s * jx + c * jy) * 12;
    if (boleh(pos_.x + vx * dt, pos_.z, pos_.y)) pos_.x += vx * dt;
    if (boleh(pos_.x, pos_.z + vz * dt, pos_.y)) pos_.z += vz * dt;
    vy -= 40 * dt; pos_.y += vy * dt;
    const dasar = lantai(pos_.x, pos_.z, pos_.y);
    if (pos_.y <= dasar) {
      pos_.y = dasar; vy = 0;
      if (set.void && dasar === 0 && !parts.some(d => d.cc && kena(pos_.x, pos_.z, d) && Math.abs(atasY(d)) < .2)) respawn();
    }
    if (vx || vz) aku.g.rotation.y = Math.atan2(vx, vz);
    const d = { j: vx || vz ? 1 : 0, u: pos_.y > dasar + .05 ? 1 : 0, e: 0, m: 0 };
    gerak(aku, t, d);
    for (const k in lain) {
      const r = lain[k];
      r.g.position.lerp(new THREE.Vector3(r.d.x, r.d.y, r.d.z), .2); r.g.rotation.y = r.d.r; gerak(r, t, r.d);
    }
    kam.position.set(pos_.x + s * 16, pos_.y + 10, pos_.z + c * 16); kam.lookAt(pos_.x, pos_.y + 3, pos_.z);
    mesinP.render(dunia, kam);
    if (t - kirim > 100) {
      kirim = t;
      nodeku.set({ ...d, x: +pos_.x.toFixed(2), y: +pos_.y.toFixed(2), z: +pos_.z.toFixed(2),
        r: +aku.g.rotation.y.toFixed(2), n: saya.display || nama, a: saya.avatar || null }).catch(salah);
    }
  })();
  tKeluar.onclick = () => {
    cancelAnimationFrame(frame); removeEventListener("resize", ukur); ruangP.off("value", dengar);
    nodeku.onDisconnect().cancel(); nodeku.remove(); mesinP.dispose(); mesinP.forceContextLoss(); akar.remove();
  };
}
auth.onAuthStateChanged(u => { if (u) db.ref("peta").on("value", s => gambarGame(s.val() || {}), salah); });
