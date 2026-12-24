// PENGATURAN
const JENIS_PART = ["kotak", "bola", "segitiga", "tabung", "bintang", "seat", "spawn"];
document.head.insertAdjacentHTML("beforeend", `<style>
#bengkel{position:fixed;top:0;left:0;z-index:20;transform-origin:top left;overflow:hidden;touch-action:none;user-select:none}
#bengkel canvas{display:block}
#bengkel>button{position:absolute;background:#000a}
.atas{position:absolute;top:8px;left:8px;display:flex;gap:6px}.atas button{background:#000a;padding:9px 11px}
#pad{position:absolute;right:10px;bottom:10px;display:grid;grid-template-columns:64px 64px;gap:5px}#pad button{background:#000a;padding:9px 0}
#out{position:absolute;right:10px;top:60px;width:42%;max-height:40%;overflow:auto;background:#000c;font:12px monospace;padding:8px;border-radius:8px}
</style>`);

document.head.insertAdjacentHTML("beforeend", `<style>
#bengkel #bLogo,#bengkel #bChat,#bengkel #emo,#bengkel #lompat {
  position:absolute;
  z-index:30;
  background:#102638dd;
  color:white;
  border-radius:16px;
}
#bengkel #bLogo {left:10px;top:10px;width:58px;height:58px}
#bengkel #bChat {left:76px;top:10px;width:58px;height:58px}
#bengkel #stik {left:30px;bottom:25px}
#bengkel #lompat {right:25px;bottom:25px;width:75px;height:75px;border-radius:50%}
#bengkel #emo {right:35px;bottom:115px;width:60px;height:60px}
#bengkel #darah {
  position:absolute;right:15px;top:18px;
  width:160px;height:16px;
  background:#555;border-radius:10px;overflow:hidden;
}
#bengkel #darah i {
  display:block;width:100%;height:100%;background:#35d07f;
}
#bengkel #panel {
  position:absolute;left:10px;top:80px;
  width:min(330px,75%);max-height:75%;
  overflow:auto;background:#102638ee;
  padding:12px;border-radius:15px;z-index:40;
}
#bengkel #panel button {display:block;width:100%;margin:5px 0;padding:10px}
</style>`);


// PULAU HIU: PEMBUAT
document.querySelectorAll(".sampul").forEach(s => s.parentElement.append(el("small", "oleh Owner")));

// DAFTAR PROYEK
async function daftarProyek() {
  const d = (await akun("proyek").get()).val() || {};
  buka(el("h2", "🗺️ Map milik @" + nama),
    el("button", "＋ Map baru", "utama lebar", () => bukaStudio(db.ref().push().key)),
    ...Object.entries(d).flatMap(([id, p]) => [
      el("button", "📂 " + p.nama, "lebar", () => bukaStudio(id)),
      el("button", "🗑️ Hapus " + p.nama, "", () => buka(el("h2", `Yakin hapus "${p.nama}"?`),
        el("button", "Batal", "utama lebar", daftarProyek),
        el("button", "Ya, hapus", "lebar", () => akun("proyek/" + id).remove().then(daftarProyek).catch(salah))))
    ]));
}
$("keluar").before(el("button", "🗺️ Create Game", "lebar", daftarProyek));

// BENTUK PART
function geoPart(b) {
  if (b !== "bintang") return (BENTUK[b] || BENTUK.kotak)();
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .22 : .5;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: .4, bevelEnabled: false }).translate(0, 0, -.2);
}
const partBaru = b => ({ b, n: b, x: 0, y: 2, z: 0, rx: 0, ry: 0, rz: 0, cc: true, an: true,
  sx: b === "spawn" ? 6 : 4, sy: b === "spawn" ? .5 : b === "seat" ? 1 : 4, sz: b === "spawn" ? 6 : 4,
  w: b === "spawn" ? "#888888" : b === "seat" ? "#5d4037" : "#4fa3ff" });

// EDITOR
async function bukaStudio(id) {
  if ($("bengkel") || $("arena")) return;
  const lama = (await akun("proyek/" + id).get()).val() || { nama: "Map baru", parts: [{ ...partBaru("spawn"), y: .25 }] };
  let judul = lama.nama;
  tampil("lembar", false);
  const akar = el("div"); akar.id = "bengkel";
  const mesinS = new THREE.WebGLRenderer({ antialias: true }), kv = mesinS.domElement;
  const dunia = adeganBaru(); dunia.background = new THREE.Color("#8fd3ff");
  const kam = new THREE.PerspectiveCamera(60, 1, .1, 800); kam.rotation.order = "YXZ";
  const alas = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 200), new THREE.MeshLambertMaterial({ color: "#5aa95a" }));
  alas.position.y = -.5; dunia.add(alas, new THREE.GridHelper(200, 50));
  const isi = new THREE.Group(); dunia.add(isi);
  const pilih = new Set();
  let salinan = [], mode = 0, langkah = 2, yaw = 0, pitch = -.4, jx = 0, jy = 0, miring = false, menu_ = "", main = null, frame, lalu = performance.now();
  kam.position.set(0, 18, 34);

  const terapkan = m => {
    const d = m.userData;
    m.position.set(d.x, d.y, d.z); m.scale.set(d.sx, d.sy, d.sz); m.rotation.set(d.rx, d.ry, d.rz);
    m.material.color.set(d.w); m.material.emissive.set(pilih.has(m) ? "#444444" : "#000000");
  };
  const tambah = d => {
    const m = new THREE.Mesh(geoPart(d.b), new THREE.MeshLambertMaterial());
    m.userData = { ...d }; isi.add(m); terapkan(m); return m;
  };
  (lama.parts || []).forEach(tambah);
  const segar = () => isi.children.forEach(terapkan);
  const ubah = f => { pilih.forEach(m => f(m.userData)); segar(); };
  const buangPart = m => { pilih.delete(m); isi.remove(m); m.geometry.dispose(); m.material.dispose(); };
  const simpan = () => akun("proyek/" + id).set({ nama: judul, parts: isi.children.map(m => m.userData), w: Date.now() })
    .then(() => pesan("Tersimpan")).catch(salah);

  // TAMPILAN
  const atas = el("div", "", "atas"), pad = el("div"), panel = el("div", "", "sembunyi"), out = el("div", "", "sembunyi");
  pad.id = "pad"; panel.id = "panel"; out.id = "out";
  const stik = el("div"); stik.id = "stik"; stik.append(el("i"));
  const tLompat = el("button", "⬆", "sembunyi"); tLompat.id = "lompat";
  const log = t => out.append(el("div", "> " + t));
  const bukaMenu = (nm, paksa) => {
    if (menu_ === nm && !paksa) { menu_ = ""; return panel.classList.add("sembunyi"); }
    menu_ = nm; panel.classList.remove("sembunyi");
    if (nm === "part") return panel.replaceChildren(...JENIS_PART.map(b => el("button", "+ " + b, "lebar", () => {
      const d = partBaru(b), v = new THREE.Vector3(0, 0, -20).applyEuler(kam.rotation).add(kam.position);
      d.x = Math.round(v.x); d.z = Math.round(v.z); d.y = d.sy / 2;
      pilih.clear(); pilih.add(tambah(d)); segar();
    })));
    if (nm === "daftar") return panel.replaceChildren(...isi.children.map(m =>
      el("button", m.userData.n, "lebar" + (pilih.has(m) ? " utama" : ""), () => {
        pilih.has(m) ? pilih.delete(m) : pilih.add(m); segar(); bukaMenu(nm, true);
      })));
    const pertama = [...pilih][0];
    const nm_ = el("input"), warna = el("input"), jdl = el("input");
    nm_.placeholder = "Nama part"; nm_.value = pertama ? pertama.userData.n : "";
    nm_.onchange = () => ubah(d => d.n = nm_.value.slice(0, 30));
    warna.type = "color"; warna.value = pertama ? pertama.userData.w : "#4fa3ff";
    warna.onchange = () => ubah(d => d.w = warna.value);
    jdl.value = judul; jdl.onchange = () => judul = jdl.value.trim().slice(0, 30) || "Map baru";
    const tbl = (t, f) => el("button", t, "lebar", () => { f(); segar(); bukaMenu("alat", true); });
    const salin = () => salinan = [...pilih].map(m => ({ ...m.userData }));
    const tempel = () => { pilih.clear(); salinan.forEach(d => pilih.add(tambah({ ...d, x: d.x + 2, z: d.z + 2 }))); };
    const hapus = () => [...pilih].forEach(buangPart);
    panel.replaceChildren(el("p", "Nama map"), jdl, el("p", `Dipilih: ${pilih.size}`), nm_, warna,
      tbl("Pilih semua", () => isi.children.forEach(m => pilih.add(m))), tbl("Batal pilih", () => pilih.clear()),
      tbl("Duplikat", () => { salin(); tempel(); }), tbl("Salin", salin), tbl("Tempel", tempel),
      tbl("Potong", () => { salin(); hapus(); }), tbl("Hapus", hapus),
      tbl("CanCollide: " + (pertama ? pertama.userData.cc : "-"), () => { const v = pertama && !pertama.userData.cc; ubah(d => d.cc = v); }),
      tbl("Anchored: " + (pertama ? pertama.userData.an : "-"), () => { const v = pertama && !pertama.userData.an; ubah(d => d.an = v); }));
  };
  const MODE = ["Geser", "Ukuran", "Putar"];
  const tMode = el("button", "Geser", "", () => { mode = (mode + 1) % 3; tMode.textContent = MODE[mode]; });
  const tStep = el("button", "Step 2", "", () => { langkah = langkah === 2 ? .5 : 2; tStep.textContent = "Step " + langkah; });
  pad.append(tMode, tStep, ...["x", "y", "z"].flatMap(s => [-1, 1].map(a => el("button", s.toUpperCase() + (a < 0 ? "−" : "+"), "", () => ubah(d => {
    if (mode === 0) d[s] += a * langkah;
    else if (mode === 1) d["s" + s] = Math.max(.5, Math.min(60, d["s" + s] + a * langkah));
    else d["r" + s] += a * Math.PI / 12;
  })))));

  // TES MAIN
  const mulai = () => {
    pilih.clear(); segar(); menu_ = "";
    const aku = rig(saya.avatar), spawn = isi.children.find(m => m.userData.b === "spawn"), s = spawn && spawn.userData;
    aku.g.position.set(s ? s.x : 0, s ? s.y + s.sy / 2 : 0, s ? s.z : 0); dunia.add(aku.g);
    main = { aku, vy: 0, duduk: null, bebas: 0 }; pitch = -.4;
    isi.children.forEach(m => m.userData.v = 0);
    out.replaceChildren(el("button", "✕", "", () => out.classList.add("sembunyi")));
    out.classList.remove("sembunyi"); log("Play dimulai, " + isi.children.length + " part");
    for (const x of [panel, pad, atas]) x.classList.add("sembunyi");
    for (const x of [tStop, tOut, tLompat]) x.classList.remove("sembunyi");
  };
  const stop = () => {
    dunia.remove(main.aku.g); buang(main.aku.b); main = null; segar();
    for (const x of [out, tStop, tOut, tLompat]) x.classList.add("sembunyi");
    for (const x of [pad, atas]) x.classList.remove("sembunyi");
    pitch = -.4;
  };
  const tStop = el("button", "⏹ Stop", "sembunyi", stop), tOut = el("button", "📄 Output", "sembunyi", () => out.classList.toggle("sembunyi"));
  tStop.style.cssText = "left:8px;top:8px"; tOut.style.cssText = "left:110px;top:8px";
  const atasY = m => m.position.y + m.userData.sy / 2;
  const kena = (x, z, d) => Math.abs(x - d.x) < d.sx / 2 + .7 && Math.abs(z - d.z) < d.sz / 2 + .7;
  const lantai = (x, z, y, kecuali) => Math.max(0, ...isi.children.filter(m => m !== kecuali && m.userData.cc && kena(x, z, m.userData) && y >= atasY(m) - .8).map(atasY));
  const boleh = (x, z, y) => !isi.children.some(m => m.userData.cc && kena(x, z, m.userData) && y < atasY(m) - .8 && y + 4.8 > m.position.y - m.userData.sy / 2);
  tLompat.onpointerdown = () => {
    if (!main) return;
    const p = main.aku.g.position;
    if (main.duduk) { main.duduk = null; main.bebas = performance.now() + 1000; main.vy = 17; }
    else if (p.y <= lantai(p.x, p.z, p.y) + .1) main.vy = 17;
  };
  const jalanMain = (t, dt) => {
    const a = main.aku, p = a.g.position, c = Math.cos(yaw), s = Math.sin(yaw);
    for (const m of isi.children) {
      const d = m.userData;
      if (d.an) continue;
      const dasar = lantai(d.x, d.z, m.position.y - d.sy / 2, m) + d.sy / 2;
      d.v -= 40 * dt; m.position.y += d.v * dt;
      if (m.position.y <= dasar) { if (d.v < -3) log(d.n + " jatuh ke bawah"); m.position.y = dasar; d.v = 0; }
    }
    let vx = (c * jx + s * jy) * 12, vz = (-s * jx + c * jy) * 12, udara = 0;
    if (main.duduk) { vx = vz = 0; p.set(main.duduk.userData.x, atasY(main.duduk) - 1.3, main.duduk.userData.z); }
    else {
      if (boleh(p.x + vx * dt, p.z, p.y)) p.x += vx * dt;
      if (boleh(p.x, p.z + vz * dt, p.y)) p.z += vz * dt;
      main.vy -= 40 * dt; p.y += main.vy * dt;
      const dasar = lantai(p.x, p.z, p.y);
      if (p.y <= dasar) { p.y = dasar; main.vy = 0; }
      udara = p.y > dasar + .05 ? 1 : 0;
      const kursi = !udara && t > main.bebas && isi.children.find(m => m.userData.b === "seat" && kena(p.x, p.z, m.userData) && Math.abs(p.y - atasY(m)) < .2);
      if (kursi) { main.duduk = kursi; log("Duduk di " + kursi.userData.n); }
    }
    if (vx || vz) a.g.rotation.y = Math.atan2(vx, vz);
    gerak(a, t, { j: vx || vz ? 1 : 0, u: udara, e: 0, m: 0 });
    if (main.duduk) a.kaki.forEach(k => k.rotation.x = -1.57);
    kam.position.set(p.x + s * 16, p.y + 10, p.z + c * 16); kam.lookAt(p.x, p.y + 3, p.z);
  };

  // KONTROL
  atas.append(el("button", "✕", "", async () => {
    await simpan(); cancelAnimationFrame(frame); removeEventListener("resize", ukur);
    mesinS.dispose(); mesinS.forceContextLoss(); akar.remove(); daftarProyek();
  }), el("button", "💾", "", simpan), el("button", "▶", "", mulai), el("button", "+ Part", "", () => bukaMenu("part")),
    el("button", "Alat", "", () => bukaMenu("alat")), el("button", "Daftar", "", () => bukaMenu("daftar")));
  akar.append(kv, atas, pad, panel, out, stik, tLompat, tStop, tOut);
  document.body.append(akar);
  const ukur = () => {
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    miring = innerHeight > innerWidth;
    const w = miring ? innerHeight : innerWidth, h = miring ? innerWidth : innerHeight;
    akar.style.width = w + "px"; akar.style.height = h + "px";
    akar.style.transform = miring ? `translate(${innerWidth}px,0) rotate(90deg)` : "none";
    mesinS.setSize(w, h); kam.aspect = w / h; kam.updateProjectionMatrix();
  };
  addEventListener("resize", ukur); ukur();
  const pos = e => miring ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
  let pusat = null, sentuh = null;
  stik.onpointerdown = e => { stik.setPointerCapture(e.pointerId); pusat = pos(e); };
  stik.onpointermove = e => {
    if (!pusat) return;
    const [x, y] = pos(e);
    let dx = x - pusat[0], dy = y - pusat[1];
    const n = Math.max(1, Math.hypot(dx, dy) / 40);
    dx /= n; dy /= n; jx = dx / 40; jy = dy / 40;
    stik.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  };
  stik.onpointerup = stik.onpointercancel = () => { pusat = null; jx = jy = 0; stik.firstChild.style.transform = ""; };
  kv.onpointerdown = e => sentuh = { p: pos(e), geser: 0 };
  kv.onpointermove = e => {
    if (!sentuh) return;
    const p = pos(e), dx = p[0] - sentuh.p[0], dy = p[1] - sentuh.p[1];
    sentuh.p = p; sentuh.geser += Math.abs(dx) + Math.abs(dy);
    yaw -= dx * .006; pitch = Math.max(-1.4, Math.min(1.4, pitch - dy * .006));
  };
  kv.onpointerup = () => {
    if (sentuh && sentuh.geser < 8 && !main) {
      const [x, y] = sentuh.p, sinar = new THREE.Raycaster();
      sinar.setFromCamera(new THREE.Vector2(x / kv.clientWidth * 2 - 1, 1 - y / kv.clientHeight * 2), kam);
      const kenaSinar = sinar.intersectObjects(isi.children)[0];
      pilih.clear(); if (kenaSinar) pilih.add(kenaSinar.object);
      segar(); if (menu_ === "alat" || menu_ === "daftar") bukaMenu(menu_, true);
    }
    sentuh = null;
  };

    // PANAH GESER / UKURAN
  [...pad.children].slice(2).forEach(b => b.remove()); // buang tombol X Y Z
  const panah = new THREE.Group(); dunia.add(panah);
  const ARAH = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  const atasSumbu = new THREE.Vector3(0, 1, 0);
  for (const [s, warna] of [["x", "#ff3b30"], ["y", "#34c759"], ["z", "#0a84ff"]]) {
    const g = new THREE.Group();
    const bahan = new THREE.MeshBasicMaterial({ color: warna, depthTest: false });
    const bagian = (geo, y, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y; m.renderOrder = 10; m.userData.sumbu = s; g.add(m);
    };
    bagian(new THREE.CylinderGeometry(.18, .18, 2.6, 8), 1.3, bahan);
    bagian(new THREE.ConeGeometry(.65, 1.4, 12), 3.3, bahan);
    bagian(new THREE.CylinderGeometry(.9, .9, 4.4, 8), 2.2, new THREE.MeshBasicMaterial({ visible: false })); // area sentuh
    g.quaternion.setFromUnitVectors(atasSumbu, ARAH[s]); g.userData.sumbu = s;
    panah.add(g);
  }

  // PANAH IKUT PART
  (function ikut() {
    if (!akar.isConnected) return;
    requestAnimationFrame(ikut);
    const m = [...pilih][0];
    panah.visible = !!m && !main;
    if (!panah.visible) return;
    const skala = Math.max(.6, kam.position.distanceTo(m.position) / 30);
    panah.position.copy(m.position); panah.scale.setScalar(skala);
    panah.children.forEach(g => {
      const s = g.userData.sumbu;
      g.position.copy(ARAH[s]).multiplyScalar(m.userData["s" + s] / 2 / skala);
    });
  })();

  // TARIK PANAH
  let tarik = null;
  const keLayar = v => {
    const q = v.clone().project(kam);
    return [(q.x + 1) / 2 * kv.clientWidth, (1 - q.y) / 2 * kv.clientHeight];
  };
  const turunAsli = kv.onpointerdown, geserAsli = kv.onpointermove, lepasAsli = kv.onpointerup;
  kv.onpointerdown = e => {
    if (!main && pilih.size) {
      const [x, y] = pos(e), sinar = new THREE.Raycaster();
      sinar.setFromCamera(new THREE.Vector2(x / kv.clientWidth * 2 - 1, 1 - y / kv.clientHeight * 2), kam);
      const kenaPanah = sinar.intersectObjects(panah.children, true)[0];
      if (kenaPanah) {
        const s = kenaPanah.object.userData.sumbu, tengah = [...pilih][0].position;
        const a = keLayar(tengah), b = keLayar(tengah.clone().add(ARAH[s]));
        tarik = { s, x, y, vx: b[0] - a[0], vy: b[1] - a[1], awal: [...pilih].map(m => [m.userData, { ...m.userData }]) };
        kv.setPointerCapture(e.pointerId);
        return;
      }
    }
    turunAsli(e);
  };
  kv.onpointermove = e => {
    if (!tarik) return geserAsli(e);
    const [x, y] = pos(e), { s, vx, vy } = tarik, dx = x - tarik.x, dy = y - tarik.y;
    const jarak = (dx * vx + dy * vy) / Math.max(25, vx * vx + vy * vy);
    const q = Math.round(jarak / langkah) * langkah;
    for (const [d, lama] of tarik.awal) {
      if (mode === 0) d[s] = lama[s] + q;
      else if (mode === 1) {
        const baru = Math.max(.5, Math.min(60, lama["s" + s] + q));
        d["s" + s] = baru;
        d[s] = lama[s] + (baru - lama["s" + s]) / 2; // sisi seberang tetap diam
      } else d["r" + s] = lama["r" + s] + Math.round((dx - dy) / 25) * Math.PI / 12;
    }
    segar();
  };
  kv.onpointerup = kv.onpointercancel = e => {
    if (tarik) tarik = null;
    else lepasAsli(e);
      };
      // WORKSPACE, PENGATURAN, TUTORIAL
  let multi = false, dipindah = [], setelan = { void: false, langit: "#8fd3ff" };
  document.head.insertAdjacentHTML("beforeend", "<style>#pesan{z-index:60}</style>");
  const anak = idn => isi.children.filter(m => m.userData.induk === idn);
  const turunan = m => anak(m.userData.id).flatMap(a => [a, ...turunan(a)]);
  const rapikan = () => {
    const ada = new Set(), ganti = {}, salinanBaru = [];
    for (const m of isi.children) {
      const d = m.userData;
      if (!d.id || ada.has(d.id)) {
        const idLama = d.id;
        d.id = db.ref().push().key;
        if (idLama) { ganti[idLama] = d.id; salinanBaru.push(d); }
      }
      ada.add(d.id);
    }
    salinanBaru.forEach(d => { if (ganti[d.induk]) d.induk = ganti[d.induk]; });
  };

  // PANEL WORKSPACE
  const bukaWS = () => {
    menu_ = "ws"; rapikan(); panel.classList.remove("sembunyi");
    const aksi = (t, f) => el("button", t, "lebar", () => { f(); segar(); bukaWS(); });
    const semuaId = new Set(isi.children.map(m => m.userData.id));
    const baris = (m, tingkat) => [
      el("button", "— ".repeat(tingkat) + m.userData.n, "lebar" + (pilih.has(m) ? " utama" : ""), () => {
        if (!multi) { pilih.clear(); pilih.add(m); }
        else pilih.has(m) ? pilih.delete(m) : pilih.add(m);
        segar(); bukaWS();
      }),
      ...anak(m.userData.id).flatMap(a => baris(a, tingkat + 1))
    ];
    panel.replaceChildren(el("h3", "🌳 Workspace"),
      aksi("Multi select: " + (multi ? "ON" : "OFF"), () => multi = !multi),
      aksi("Pilih semua child", () => [...pilih].flatMap(turunan).forEach(m => pilih.add(m))),
      aksi("✂️ Potong (mau dipindah)", () => { dipindah = [...pilih]; pilih.clear(); }),
      aksi("📥 Tempel ke dalam part", () => {
        const tujuan = [...pilih][0];
        if (!tujuan) return;
        dipindah.forEach(m => {
          if (m !== tujuan && m.parent === isi && !turunan(m).includes(tujuan)) m.userData.induk = tujuan.userData.id;
        });
        dipindah = [];
      }),
      aksi("Keluarkan ke Workspace", () => pilih.forEach(m => delete m.userData.induk)),
      aksi("Hapus + child", () => new Set([...pilih].flatMap(m => [m, ...turunan(m)])).forEach(buangPart)),
      el("p", dipindah.length ? "Pilih part tujuan, lalu tekan Tempel ke dalam" : ""),
      ...isi.children.filter(m => !semuaId.has(m.userData.induk)).flatMap(m => baris(m, 0)));
  };

  // MULTI SELECT LEWAT TAP
  const lepasSebelum = kv.onpointerup;
  kv.onpointerup = e => {
    const tap = sentuh && sentuh.geser < 8 && !main, dulu = [...pilih];
    lepasSebelum(e);
    if (tap && multi) {
      const baru = [...pilih][0];
      pilih.clear(); dulu.forEach(m => pilih.add(m));
      if (baru) pilih.has(baru) ? pilih.delete(baru) : pilih.add(baru);
      segar();
    }
    if (tap && menu_ === "ws") bukaWS();
  };

  // PENGATURAN
  const pakaiSetelan = () => {
    alas.visible = !setelan.void;
    dunia.children.forEach(o => { if (o.type === "GridHelper") o.visible = !setelan.void; });
    dunia.background.set(setelan.langit);
  };
  const simpanSetelan = () => { pakaiSetelan(); akun("setelan/" + id).set(setelan).catch(salah); };
  akun("setelan/" + id).get().then(s => { setelan = { ...setelan, ...s.val() }; pakaiSetelan(); });
  const bukaSet = () => {
    menu_ = "set"; panel.classList.remove("sembunyi");
    const langit = el("input"); langit.type = "color"; langit.value = setelan.langit;
    langit.onchange = () => { setelan.langit = langit.value; simpanSetelan(); };
    panel.replaceChildren(el("h3", "⚙️ Pengaturan"),
      el("button", "Baseplate: " + (setelan.void ? "Void (kosong)" : "ada"), "lebar", () => { setelan.void = !setelan.void; simpanSetelan(); bukaSet(); }),
      el("p", "Warna langit"), langit,
      el("button", "🧹 Hapus semua part", "lebar", () => panel.replaceChildren(el("h3", "Yakin hapus semua?"),
        el("button", "Batal", "utama lebar", bukaSet),
        el("button", "Ya, hapus", "lebar", () => { [...isi.children].forEach(buangPart); bukaSet(); }))));
  };

  // TUTORIAL
  const PETUNJUK = ["Geser layar untuk melihat, joystick untuk terbang.", "Tekan + Part untuk memunculkan bentuk.",
    "Tap part, lalu tarik panahnya. Tombol Geser mengganti fungsi panah.", "Alat: nama, warna, CanCollide, Anchored, salin, hapus.",
    "🌳: Potong part, pilih tujuan, lalu Tempel ke dalam.", "▶ tes main, 💾 simpan."];
  const kotak = el("div", "", "sembunyi");
  kotak.style.cssText = "position:absolute;left:28%;bottom:10px;width:44%;background:#000d;border-radius:12px;padding:10px";
  akar.append(kotak);
  const tutup = () => { kotak.classList.add("sembunyi"); localStorage.setItem("tutorialStudio", "1"); };
  const tutorial = i => {
    kotak.classList.remove("sembunyi");
    kotak.replaceChildren(el("p", `${i + 1}/${PETUNJUK.length}. ${PETUNJUK[i]}`), el("button", "Tutup", "", tutup),
      el("button", i < PETUNJUK.length - 1 ? "Lanjut" : "Selesai", "utama", () => i < PETUNJUK.length - 1 ? tutorial(i + 1) : tutup()));
  };
  if (!localStorage.getItem("tutorialStudio")) tutorial(0);
  atas.append(el("button", "🌳", "", () => menu_ === "ws" ? bukaMenu("ws") : bukaWS()),
    el("button", "⚙️", "", () => menu_ === "set" ? bukaMenu("set") : bukaSet()),
    el("button", "❓", "", () => tutorial(0)));

  // ANAK IKUT INDUK DAN VOID
  (function ikutAnak() {
    if (!akar.isConnected) return;
    requestAnimationFrame(ikutAnak);
    if (main) {
      kotak.classList.add("sembunyi");
      const p = main.aku.g.position;
      if (setelan.void && p.y <= .05 && !isi.children.some(m => m.userData.cc && kena(p.x, p.z, m.userData) && Math.abs(atasY(m) - p.y) < .2)) {
        const sp = isi.children.find(m => m.userData.b === "spawn");
        p.set(sp ? sp.position.x : 0, sp ? atasY(sp) : 10, sp ? sp.position.z : 0);
        main.vy = 0; log("Jatuh ke void, respawn");
      }
      return;
    }
    rapikan();
    let berubah = false;
    for (const m of isi.children) {
      const d = m.userData, l = m.jejak;
      if (l && l.sx === d.sx && l.sy === d.sy && l.sz === d.sz) {
        const dx = d.x - l.x, dy = d.y - l.y, dz = d.z - l.z;
        if (dx || dy || dz) anak(d.id).filter(a => !pilih.has(a)).forEach(a => {
          a.userData.x += dx; a.userData.y += dy; a.userData.z += dz; berubah = true;
        });
      }
      m.jejak = { ...d };
    }
    if (berubah) segar();
  })();
    
  // LOOP
  (function putar(t = performance.now()) {
    frame = requestAnimationFrame(putar);
    const dt = Math.min((t - lalu) / 1000, .05); lalu = t;
    if (main) jalanMain(t, dt);
    else {
      kam.rotation.set(pitch, yaw, 0);
      kam.translateZ(jy * 25 * dt); kam.translateX(jx * 25 * dt);
    }
    mesinS.render(dunia, kam);
  })();
}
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

const stik = el("div");
stik.id = "stik";
stik.append(el("i"));

const tLompat = el("button", "⬆");
tLompat.id = "lompat";

const bLogo = el("button");
bLogo.innerHTML = '<img src="logo.png" style="width:100%;height:100%;object-fit:contain;border-radius:14px">';
bLogo.id = "bLogo";

const bChat = el("button", "💬");
bChat.id = "bChat";

const tEmo = el("button", "😄");
tEmo.id = "emo";

const panel = el("div", "", "sembunyi");
panel.id = "panel";

const darah = el("div");
darah.id = "darah";
darah.innerHTML = "<i></i>";

akar.append(kv, stik, tLompat, bLogo, bChat, tEmo, panel, darah);
document.body.append(akar);


  const atasY = d => d.y + d.sy / 2;
  const kena = (x, z, d) => Math.abs(x - d.x) < d.sx / 2 + .7 && Math.abs(z - d.z) < d.sz / 2 + .7;
  const lantai = (x, z, y) => Math.max(0, ...parts.filter(d => d.cc && kena(x, z, d) && y >= atasY(d) - .8).map(atasY));
  const boleh = (x, z, y) => window.tembus || !parts.some(d => d.cc && kena(x, z, d) && y < atasY(d) - .8 && y + 4.8 > d.y - d.sy / 2);
  const aku = rig(saya.avatar);
const pos_ = aku.g.position;
const sp = parts.find(d => d.b === "spawn");

let jx = 0, jy = 0, vy = 0, yaw = 0, xGeser = null, pusat = null, miring = false, kirim = 0, lalu = performance.now(), frame;

const respawn = () => {
  pos_.set(
    sp ? sp.x : 0,
    sp ? atasY(sp) : 0,
    sp ? sp.z : 0
  );
  vy = 0;
};

respawn();
dunia.add(aku.g);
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
  
  // ===== KELUAR =====
  let emote = 0, dengarChat = null, semua = [], lihat = null;
  const logChat = db.ref("dunia/peta_" + id + "Log");
  function keluarGame() {
    cancelAnimationFrame(frame);
    removeEventListener("resize", ukur);
    ruangP.off("value", dengar);
    logChat.off("value", dengarChat);
    nodeku.onDisconnect().cancel(); logChat.child(uid).onDisconnect().cancel();
    nodeku.remove(); logChat.child(uid).remove();
    mesinP.dispose(); mesinP.forceContextLoss(); akar.remove();
  }

  // ===== MENU LOGO =====
  pasangMenuGame({ logo: bLogo, panel, ruangGame: ruangP, keluar: keluarGame, reset: respawn });
  const tutup = () => panel.classList.add("sembunyi");

  // ===== EMOTE =====
  tEmo.onclick = () => {
    panel.replaceChildren(...["💃 Dance", "👉 Nunjuk", "👋 Lambai"].map((t, i) =>
      el("button", t, "lebar", () => { emote = i + 1; tutup(); })));
    panel.classList.remove("sembunyi");
  };

  // ===== CHAT =====
  const riwayat = el("div"), input = el("input");
  input.placeholder = "Ketik pesan"; input.maxLength = 60;
  const gambarChat = () => riwayat.replaceChildren(...semua.map(m => el("p", m.n + ": " + m.t)));
  const kirimChat = () => {
    const teks = input.value.trim();
    if (!teks) return;
    input.value = ""; input.blur(); tutup();
    logChat.child(uid).push({ n: saya.display || nama, t: teks, w: firebase.database.ServerValue.TIMESTAMP }).catch(salah);
  };
  input.onkeydown = e => { if (e.key === "Enter") kirimChat(); };
  bChat.onclick = () => {
    gambarChat();
    panel.replaceChildren(riwayat, input, el("button", "Kirim", "utama lebar", kirimChat), el("button", "Tutup", "lebar", tutup));
    panel.classList.remove("sembunyi");
  };
  logChat.child(uid).onDisconnect().remove();
  dengarChat = logChat.on("value", s => {
    const list = [];
    for (const [pid, isiLog] of Object.entries(s.val() || {}))
      for (const [kunci, m] of Object.entries(isiLog)) list.push({ ...m, pid, kunci });
    semua = list.sort((a, b) => a.w - b.w).slice(-30);
    if (lihat) for (const m of semua) if (!lihat.has(m.kunci)) {
      const k = m.pid === uid ? aku : lain[m.pid];
      if (k) bubble(k, m.t);
    }
    lihat = new Set(semua.map(m => m.kunci));
    gambarChat();
  }, salah);

  // ===== LOOP GAME =====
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
    if (vx || vz) { aku.g.rotation.y = Math.atan2(vx, vz); emote = 0; }
    const d = { j: vx || vz ? 1 : 0, u: pos_.y > dasar + .05 ? 1 : 0, e: emote, m: 0 };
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
}
auth.onAuthStateChanged(u => { if (u) db.ref("peta").on("value", s => gambarGame(s.val() || {}), salah); });
// ===================== STUDIO BARU - TAHAP 1 =====================
document.head.insertAdjacentHTML("beforeend", `<style>
#bengkel .atas{position:absolute;left:8px;top:8px;right:220px;display:flex;flex-wrap:wrap;gap:4px}
#bengkel .atas button{padding:7px 9px;background:#000b;font-size:12px}
#bengkel .atas button.aktif{background:#0a84ff}
#bengkel .kotakS{position:absolute;right:6px;width:208px;overflow:auto;background:#f2f2f2;color:#111;font-size:12px;touch-action:pan-y}
#bengkel .kotakS button{display:block;width:100%;text-align:left;background:none;color:#111;padding:4px 6px;margin:0}
#bengkel .kotakS button.aktif{background:#b9d9ff}
#bengkel .kotakS label{display:flex;justify-content:space-between;align-items:center;gap:4px;padding:2px 6px}
#bengkel .kotakS input{width:105px;padding:2px;margin:0;font-size:12px;color:#111;background:#fff}
#bengkel .menuS{position:absolute;left:8px;top:80px;max-height:55%;overflow:auto;display:grid;gap:4px}
#bengkel .menuS button{background:#000c;padding:8px 14px}
</style>`);

const LAYANAN = ["Workspace", "Players", "Lighting", "ReplicatedFirst", "ReplicatedStorage", "ServerScriptService", "ServerStorage", "StarterGui", "StarterPack", "StarterPlayer"];

bukaStudio = async id => {
  if ($("bengkel") || $("arena")) return;
  const lama = (await akun("proyek/" + id).get()).val() || { nama: "Map baru", parts: [{ ...partBaru("spawn"), y: .25 }] };
  const set = (await akun("setelan/" + id).get()).val() || {};
  const skrip = ((await db.ref("skripPeta/" + id).get().catch(() => null))?.val() || {}).s || [];
  let judul = lama.nama, dipilih = null, salinan = null, alat = "Select", layanan = "Workspace", tarik = null, sentuh = null, pusat = null, miring = false, yaw = 0, pitch = -.5, jx = 0, jy = 0, frame;
  tampil("lembar", false);

  // ===== DUNIA 3D =====
  const akar = el("div"); akar.id = "bengkel";
  const mesin = new THREE.WebGLRenderer({ antialias: true }), kv = mesin.domElement;
  const dunia = adeganBaru(); dunia.background = new THREE.Color(set.langit || "#8fd3ff");
  const kam = new THREE.PerspectiveCamera(60, 1, .1, 800); kam.rotation.order = "YXZ"; kam.position.set(0, 20, 34);
  const alas = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 200), new THREE.MeshLambertMaterial({ color: "#6b6f75" }));
  alas.position.y = -.5; alas.visible = !set.void;
  const kisi = new THREE.GridHelper(200, 50), isi = new THREE.Group(), panah = new THREE.Group();
  dunia.add(alas, kisi, isi, panah);

  const terapkan = m => {
    const d = m.userData;
    m.position.set(d.x, d.y, d.z); m.scale.set(d.sx, d.sy, d.sz); m.rotation.set(d.rx, d.ry, d.rz);
    m.material.color.set(d.w); m.material.emissive.set(m === dipilih ? "#333333" : "#000000");
  };
  const tambah = d => {
    const m = new THREE.Mesh(geoPart(d.b), new THREE.MeshLambertMaterial());
    m.userData = { ...d }; isi.add(m); terapkan(m); return m;
  };
  (lama.parts || []).forEach(tambah);

  // ===== PANAH GESER / UKURAN / PUTAR =====
  for (const [s, warna] of [["x", "#ff3b30"], ["y", "#34c759"], ["z", "#0a84ff"]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.8, 10, 8), new THREE.MeshBasicMaterial({ color: warna, depthTest: false }));
    m.userData.s = s; m.renderOrder = 9; panah.add(m);
  }
  const aturPanah = () => {
    panah.visible = !!dipilih && alat !== "Select";
    if (!panah.visible) return;
    const d = dipilih.userData;
    for (const m of panah.children) {
      const s = m.userData.s;
      m.position.copy(dipilih.position); m.position[s] += d["s" + s] / 2 + 2;
    }
  };

  // ===== TAMPILAN =====
  const atas = el("div", "", "atas"), jelajah = el("div", "", "kotakS"), sifat = el("div", "", "kotakS"), menu = el("div", "", "menuS sembunyi");
  jelajah.style.cssText = "top:6px;height:46%"; sifat.style.cssText = "bottom:6px;height:48%";
  const stik = el("div"); stik.id = "stik"; stik.append(el("i"));

  const simpan = () => akun("proyek/" + id).set({ nama: judul, parts: isi.children.map(m => m.userData), w: Date.now() })
    .then(() => db.ref("skripPeta/" + id).set({ d: uid, s: skrip }))
    .then(() => pesan("Tersimpan")).catch(salah);
  const pilihPart = m => { dipilih = m; layanan = "Workspace"; isi.children.forEach(terapkan); gambar(); };
  const hapus = () => {
    if (!dipilih) return;
    isi.remove(dipilih); dipilih.geometry.dispose(); dipilih.material.dispose(); pilihPart(null);
  };
  const depan = () => new THREE.Vector3(0, 0, -20).applyEuler(kam.rotation).add(kam.position);
  const sisip = (b, ubah = {}) => {
    const d = { ...partBaru(b), ...ubah }, v = depan();
    d.x = Math.round(v.x); d.z = Math.round(v.z); d.y = ubah.y || d.sy / 2;
    menu.classList.add("sembunyi"); pilihPart(tambah(d));
  };
  const daftarMenu = list => {
    menu.replaceChildren(...list.map(([t, f]) => el("button", t, "", f)));
    menu.classList.toggle("sembunyi");
  };

  // ===== EXPLORER + PROPERTIES =====
  function baris(nama, isian) { const l = el("label", nama); l.append(isian); return l; }
  function kolom(nama, nilai, simpanNilai, jenis = "text") {
    const i = el("input"); i.type = jenis;
    if (jenis === "checkbox") { i.checked = !!nilai; i.style.width = "18px"; } else i.value = nilai;
    i.onchange = () => {
      simpanNilai(jenis === "checkbox" ? i.checked : jenis === "number" ? +i.value || 0 : i.value);
      isi.children.forEach(terapkan); if (nama === "Name") gambar();
    };
    return baris(nama, i);
  }
  const bukaSkrip = x => {
    const w = el("div"), nm = el("input"), teks = el("textarea");
    w.style.cssText = "position:absolute;left:8px;top:8px;right:8px;bottom:8px;background:#1e1e1e;padding:8px;display:flex;flex-direction:column;gap:6px;z-index:60";
    nm.value = x.n; teks.value = x.k; teks.spellcheck = false;
    teks.style.cssText = "flex:1;background:#111;color:#d4d4d4;font:13px monospace;resize:none";
    w.append(nm, teks,
      el("button", "✔ Simpan Script", "utama", () => { x.n = nm.value.slice(0, 30) || "Script"; x.k = teks.value; w.remove(); gambar(); simpan(); }),
      el("button", "🗑 Hapus Script", "", () => { skrip.splice(skrip.indexOf(x), 1); w.remove(); gambar(); simpan(); }));
    akar.append(w);
  };
  const terbuka = new Set(["Workspace"]);
  const aturAlas = ada => {
    set.void = !ada; alas.visible = ada; dipilih = null; layanan = "Workspace";
    akun("setelan/" + id).set(set).catch(salah); gambar();
  };
  function gambar() {
    jelajah.replaceChildren(el("b", " Explorer"), ...LAYANAN.flatMap(n => {
      const b = el("button", (terbuka.has(n) ? "▾ " : "▸ ") + (n === "Workspace" ? "🌍 " : "📁 ") + n, !dipilih && layanan === n ? "aktif" : "", () => {
        terbuka.has(n) ? terbuka.delete(n) : terbuka.add(n);
        dipilih = null; layanan = n; isi.children.forEach(terapkan); gambar();
      });
      if (!terbuka.has(n)) return [b];
      if (n === "ServerScriptService" || n === "StarterPlayer") return [b,
        ...skrip.filter(x => x.f === n).map(x => el("button", "　📜 " + x.n, "", () => bukaSkrip(x))),
        el("button", "　➕ Script", "", () => {
          const baru = { n: "Script" + (skrip.length + 1), f: n, k: 'print("Halo")' };
          skrip.push(baru); gambar(); bukaSkrip(baru);
        })];
      if (n !== "Workspace") return [b, el("button", "　(kosong)")];
      const lantaiDasar = set.void ? [] : [el("button", "　⬜ Baseplate", layanan === "Baseplate" ? "aktif" : "", () => {
        dipilih = null; layanan = "Baseplate"; isi.children.forEach(terapkan); gambar();
      })];
      return [b, ...lantaiDasar, ...isi.children.map(m => el("button", "　🧱 " + m.userData.n, m === dipilih ? "aktif" : "", () => pilihPart(m)))];
    }));
    sifat.replaceChildren(el("b", " Properties - " + (dipilih ? dipilih.userData.n : layanan)));
    if (dipilih) {
      const d = dipilih.userData;
      sifat.append(kolom("Name", d.n, v => d.n = String(v).slice(0, 30) || "Part"),
        kolom("Color", d.w, v => d.w = v, "color"),
        ...[["Position X", "x"], ["Position Y", "y"], ["Position Z", "z"], ["Size X", "sx"], ["Size Y", "sy"], ["Size Z", "sz"]]
          .map(([t, k]) => kolom(t, +d[k].toFixed(2), v => d[k] = k[0] === "s" ? Math.max(.5, Math.min(100, v)) : v, "number")),
        ...["x", "y", "z"].map(s => kolom("Rotation " + s.toUpperCase(), Math.round(d["r" + s] * 180 / Math.PI), v => d["r" + s] = v * Math.PI / 180, "number")),
        kolom("CanCollide", d.cc, v => d.cc = v, "checkbox"),
        kolom("Anchored", d.an, v => d.an = v, "checkbox"));
    } else if (layanan === "Baseplate") {
      sifat.append(el("button", "🗑 Hapus Baseplate", "", () => aturAlas(false)));
    } else if (layanan === "Lighting") {
      sifat.append(kolom("Sky", set.langit || "#8fd3ff", v => { set.langit = v; dunia.background.set(v); akun("setelan/" + id).set(set).catch(salah); }, "color"));
    } else if (layanan === "Workspace") {
      sifat.append(kolom("Nama map", judul, v => judul = String(v).trim().slice(0, 30) || "Map baru"));
      if (set.void) sifat.append(el("button", "➕ Pasang Baseplate", "", () => aturAlas(true)));
    } else sifat.append(el("p", "Isi folder ini dibuat di tahap berikutnya."));
  }

  // ===== TOOLBAR =====
  const tombolAlat = ["Select", "Move", "Scale", "Rotate"].map(n => el("button", n, n === alat ? "aktif" : "", () => {
    alat = n; tombolAlat.forEach(b => b.classList.toggle("aktif", b.textContent === n));
  }));
  const tutup = () => { cancelAnimationFrame(frame); removeEventListener("resize", ukur); mesin.dispose(); mesin.forceContextLoss(); akar.remove(); };
  atas.append(
    el("button", "✕", "", async () => { await simpan(); tutup(); daftarProyek(); }),
    el("button", "💾", "", simpan),
    el("button", "▶ Play", "", async () => {
      await simpan();
      const parts = isi.children.map(m => ({ ...m.userData }));
      tutup(); mainkan(id, { parts, setelan: set, maks: 20, nama: judul });
    }),
    ...tombolAlat,
    el("button", "+ Part", "", () => daftarMenu(JENIS_PART.map(b => [b, () => sisip(b)]))),
    el("button", "🧰 Toolbox", "", () => daftarMenu([
      ["🗡️ Sword", () => sisip("kotak", { n: "Sword", sx: .5, sy: 4, sz: .5, y: 2, w: "#dfe8ef", cc: false })],
      ["🧱 Tembok", () => sisip("kotak", { n: "Tembok", sx: 16, sy: 8, sz: 1, w: "#b5623c" })],
      ["🟦 Lantai", () => sisip("kotak", { n: "Lantai", sx: 16, sy: 1, sz: 16, w: "#4fa3ff" })]])),
    el("button", "Duplicate", "", () => { if (dipilih) pilihPart(tambah({ ...dipilih.userData, x: dipilih.userData.x + 2 })); }),
    el("button", "Copy", "", () => { if (dipilih) salinan = { ...dipilih.userData }; }),
    el("button", "Paste", "", () => { if (salinan) pilihPart(tambah({ ...salinan, x: salinan.x + 2 })); }),
    el("button", "Delete", "", hapus),
    el("button", "Panel", "", () => [jelajah, sifat].forEach(x => x.classList.toggle("sembunyi"))));
  akar.append(kv, atas, jelajah, sifat, menu, stik);
  document.body.append(akar);

  // ===== KONTROL SENTUH =====
  const ukur = () => {
    if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    miring = innerHeight > innerWidth;
    const w = miring ? innerHeight : innerWidth, h = miring ? innerWidth : innerHeight;
    akar.style.width = w + "px"; akar.style.height = h + "px";
    akar.style.transform = miring ? `translate(${innerWidth}px,0) rotate(90deg)` : "none";
    mesin.setSize(w, h); kam.aspect = w / h; kam.updateProjectionMatrix();
  };
  addEventListener("resize", ukur); ukur();
  const pos = e => miring ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
  const sinar = new THREE.Raycaster();
  const bidik = ([x, y]) => sinar.setFromCamera(new THREE.Vector2(x / kv.clientWidth * 2 - 1, 1 - y / kv.clientHeight * 2), kam);
  const layarDari = v => { const p = v.clone().project(kam); return [p.x * kv.clientWidth / 2, -p.y * kv.clientHeight / 2]; };

  stik.onpointerdown = e => { stik.setPointerCapture(e.pointerId); pusat = pos(e); };
  stik.onpointermove = e => {
    if (!pusat) return;
    const [x, y] = pos(e);
    let dx = x - pusat[0], dy = y - pusat[1];
    const n = Math.max(1, Math.hypot(dx, dy) / 40);
    dx /= n; dy /= n; jx = dx / 40; jy = dy / 40;
    stik.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  };
  stik.onpointerup = stik.onpointercancel = () => { pusat = null; jx = jy = 0; stik.firstChild.style.transform = ""; };

  kv.onpointerdown = e => {
    kv.setPointerCapture(e.pointerId);
    menu.classList.add("sembunyi");
    const p = pos(e); bidik(p);
    const h = panah.visible && sinar.intersectObjects(panah.children)[0];
    if (h) tarik = { s: h.object.userData.s, p };
    else sentuh = { p, geser: 0 };
  };
  kv.onpointermove = e => {
    const p = pos(e);
    if (tarik && dipilih) {
      const d = dipilih.userData, s = tarik.s, a = dipilih.position, b = a.clone();
      b[s] += 1;
      const p0 = layarDari(a), p1 = layarDari(b), vx = p1[0] - p0[0], vy = p1[1] - p0[1];
      const jarak = ((p[0] - tarik.p[0]) * vx + (p[1] - tarik.p[1]) * vy) / Math.max(1, vx * vx + vy * vy);
      if (alat === "Move") d[s] += jarak;
      else if (alat === "Scale") d["s" + s] = Math.max(.5, Math.min(100, d["s" + s] + jarak * 2));
      else d["r" + s] += jarak * .2;
      tarik.p = p; terapkan(dipilih);
    } else if (sentuh) {
      const dx = p[0] - sentuh.p[0], dy = p[1] - sentuh.p[1];
      sentuh.p = p; sentuh.geser += Math.abs(dx) + Math.abs(dy);
      yaw -= dx * .006; pitch = Math.max(-1.4, Math.min(1.4, pitch - dy * .006));
    }
  };
  kv.onpointerup = kv.onpointercancel = () => {
    if (tarik && dipilih) {
      const d = dipilih.userData;
      for (const k of ["x", "y", "z", "sx", "sy", "sz"]) d[k] = Math.round(d[k] * 2) / 2 || (k[0] === "s" ? .5 : 0);
      terapkan(dipilih); gambar();
    } else if (sentuh && sentuh.geser < 8) {
      bidik(sentuh.p);
      const h = sinar.intersectObjects(isi.children)[0];
      pilihPart(h ? h.object : null);
    }
    tarik = sentuh = null;
  };

  // ===== TES PLAY + OUTPUT =====
  let main = null;
  const out = el("div", "", "sembunyi"), tStop = el("button", "⏹ Stop", "sembunyi"), tLompat = el("button", "⬆", "sembunyi");
  out.style.cssText = "position:absolute;right:6px;top:6px;width:208px;max-height:40%;overflow:auto;background:#000c;font-size:12px;padding:6px";
  tStop.style.cssText = "left:8px;top:8px"; tLompat.id = "lompat";
  akar.append(out, tStop, tLompat);
  const log = t => { out.append(el("div", "> " + t)); out.scrollTop = out.scrollHeight; };
  const atasY = m => m.position.y + m.userData.sy / 2;
  const kena = (x, z, d) => Math.abs(x - d.x) < d.sx / 2 + .7 && Math.abs(z - d.z) < d.sz / 2 + .7;
  const lantai = (x, z, y) => {
    const h = isi.children.filter(m => m.userData.cc && kena(x, z, m.userData) && y >= atasY(m) - .8).map(atasY);
    return Math.max(set.void ? -999 : 0, ...h);
  };
  const boleh = (x, z, y) => window.tembus || !isi.children.some(m => m.userData.cc && kena(x, z, m.userData) && y < atasY(m) - .8 && y + 4.8 > m.position.y - m.userData.sy / 2);
  const keSpawn = () => {
    const s = isi.children.find(m => m.userData.b === "spawn"), d = s && s.userData;
    main.aku.g.position.set(d ? d.x : 0, d ? d.y + d.sy / 2 : 2, d ? d.z : 0); main.vy = 0;
  };
  const mulai = () => {
    pilihPart(null);
    const asli = isi.children.map(m => m.userData);
    isi.children.forEach(m => m.userData = { ...m.userData });
    main = { asli, aku: rig(saya.avatar), vy: 0, kam: kam.position.clone(), yaw, pitch };
    dunia.add(main.aku.g); keSpawn(); pitch = -.4;
    swDaftar = isi.children.map(m => m.userData).filter(d => /^(sword|pedang)/i.test(d.n));
    swPunya = swPegang = false;
    [atas, jelajah, sifat, menu].forEach(x => x.classList.add("sembunyi"));
    [out, tStop, tLompat].forEach(x => x.classList.remove("sembunyi"));
    out.replaceChildren(el("b", "📄 Output"));
    log("Play dimulai"); log("Jumlah part: " + isi.children.length);
    if (!isi.children.some(m => m.userData.b === "spawn")) log("Peringatan: tidak ada SpawnLocation");
    mulaiSkrip(skrip, isi.children.map(m => m.userData), [...isi.children], log);
  };
  tStop.onclick = () => {
    const asli = main.asli;
    dunia.remove(main.aku.g); buang(main.aku.b);
    kam.position.copy(main.kam); yaw = main.yaw; pitch = main.pitch; main = null;
    ["hotbar", "tebas", "ambil", "terbang"].forEach(x => { if ($(x)) $(x).remove(); });
    hentikanSkrip();
    isi.children.forEach((m, i) => { m.userData = asli[i]; m.visible = true; terapkan(m); });
    [out, tStop, tLompat].forEach(x => x.classList.add("sembunyi"));
    [atas, jelajah, sifat].forEach(x => x.classList.remove("sembunyi"));
    gambar();
  };
  tLompat.onpointerdown = () => {
    const p = main && main.aku.g.position;
    if (p && p.y <= lantai(p.x, p.z, p.y) + .1) main.vy = 17;
  };
  const tombol = t => [...atas.children].find(b => b.textContent === t);
  tombol("▶ Play").onclick = mulai;
  const hapusPart = tombol("Delete").onclick;
  tombol("Delete").onclick = () => !dipilih && layanan === "Baseplate" ? aturAlas(false) : hapusPart();
  const angkat = kv.onpointerup;
  kv.onpointerup = kv.onpointercancel = e => { if (main) sentuh = null; else angkat(e); };

  const jalanMain = (t, dt) => {
    const a = main.aku, p = a.g.position, c = Math.cos(yaw), s = Math.sin(yaw);
    const vx = (c * jx + s * jy) * 12, vz = (-s * jx + c * jy) * 12;
    for (const m of isi.children) {
      const d = m.userData;
      if (!d.an) m.position.y = Math.max(d.sy / 2, m.position.y - 20 * dt);
    }
    if (boleh(p.x + vx * dt, p.z, p.y)) p.x += vx * dt;
    if (boleh(p.x, p.z + vz * dt, p.y)) p.z += vz * dt;
    main.vy -= 40 * dt; p.y += main.vy * dt;
    const dasar = lantai(p.x, p.z, p.y);
    if (p.y <= dasar) { p.y = dasar; main.vy = 0; }
    if (p.y < -30) { log("Jatuh ke void, respawn"); keSpawn(); }
    if (vx || vz) a.g.rotation.y = Math.atan2(vx, vz);
    gerak(a, t, { j: vx || vz ? 1 : 0, u: p.y > dasar + .05 ? 1 : 0, e: 0, m: 0 });
    kam.position.set(p.x + s * 16, p.y + 10, p.z + c * 16); kam.lookAt(p.x, p.y + 3, p.z);
  };

  gambar();
  let lalu = performance.now();
  (function putar(t = performance.now()) {
    frame = requestAnimationFrame(putar);
    const dt = Math.min((t - lalu) / 1000, .05); lalu = t;
    if (main) { panah.visible = false; jalanMain(t, dt); }
    else {
      kam.rotation.set(pitch, yaw, 0);
      const maju = new THREE.Vector3(0, 0, -1).applyEuler(kam.rotation), kanan = new THREE.Vector3(1, 0, 0).applyEuler(kam.rotation);
      kam.position.addScaledVector(maju, -jy * 30 * dt).addScaledVector(kanan, jx * 30 * dt);
      aturPanah();
    }
    mesin.render(dunia, kam);
  })();
};
// ===================== TAHAP 2 - SCRIPT =====================
let sk = null, sceneSk = null;

// ===== RUANG AMAN (script pemain tidak bisa menyentuh akun) =====
const ISI_SK = `<script>
const daftar = {}, kirim = m => parent.postMessage(m, "*");
const print = (...a) => kirim({ t: "log", v: a.join(" ") });
const game = {
  pesan: v => kirim({ t: "pesan", v }),
  warna: (n, v) => kirim({ t: "warna", n, v }),
  pindah: (n, x, y, z) => kirim({ t: "pindah", n, x, y, z }),
  hilang: n => kirim({ t: "tampil", n, v: false }),
  muncul: n => kirim({ t: "tampil", n, v: true }),
  respawn: () => kirim({ t: "respawn" }),
  sentuh: (n, f) => { (daftar[n] = daftar[n] || []).push(f); kirim({ t: "pantau", n }); },
  tiap: (s, f) => setInterval(f, Math.max(.1, s) * 1000),
  tunggu: (s, f) => setTimeout(f, s * 1000)
};
onerror = m => print("Error: " + m);
onmessage = e => {
  if (e.data.kode) for (const s of e.data.kode) {
    try { new Function("game", "print", s.k)(game, print); } catch (x) { print(s.n + ": " + x.message); }
  }
  if (e.data.sentuh) (daftar[e.data.sentuh] || []).forEach(f => f());
};
kirim({ t: "siap" });
<\/script>`;

function hentikanSkrip() {
  if (sk) sk.bingkai.remove();
  sk = null;
}

function mulaiSkrip(kode, parts, mesh, log) {
  hentikanSkrip();
  if (!kode.length) return;
  const bingkai = document.createElement("iframe");
  bingkai.setAttribute("sandbox", "allow-scripts");
  bingkai.style.display = "none";
  bingkai.srcdoc = ISI_SK;
  sk = { bingkai, kode, parts, mesh, log, diri: null, pantau: new Set(), nempel: new Set(), cc: parts.map(d => d.cc) };
  document.body.append(bingkai);
}

function keSpawnSk() {
  const s = sk.parts.find(d => d.b === "spawn");
  if (sk.diri) sk.diri.set(s ? s.x : 0, s ? s.y + s.sy / 2 : 2, s ? s.z : 0);
}

// ===== TERIMA PERINTAH DARI SCRIPT =====
addEventListener("message", e => {
  if (!sk || e.source !== sk.bingkai.contentWindow) return;
  const m = e.data || {};
  if (m.t === "siap") sk.bingkai.contentWindow.postMessage({ kode: sk.kode }, "*");
  if (m.t === "log") sk.log(String(m.v).slice(0, 200));
  if (m.t === "pesan") pesan(String(m.v).slice(0, 80));
  if (m.t === "respawn") keSpawnSk();
  if (m.t === "pantau") sk.pantau.add(String(m.n));
  sk.parts.forEach((d, i) => {
    const o = sk.mesh[i];
    if (!o || d.n !== m.n) return;
    if (m.t === "warna" && /^#[0-9a-f]{6}$/i.test(m.v)) o.material.color.set(m.v);
    if (m.t === "pindah" && [m.x, m.y, m.z].every(Number.isFinite)) { d.x = m.x; d.y = m.y; d.z = m.z; o.position.set(m.x, m.y, m.z); }
    if (m.t === "tampil") { o.visible = !!m.v; d.cc = m.v ? sk.cc[i] : false; }
  });
});

// ===== DETEKSI SENTUH =====
const gerakSkrip = gerak;
gerak = (k, t, d) => {
  gerakSkrip(k, t, d);
  if (!sk || d.x !== undefined || !$("bengkel")) return;
  const p = sk.diri = k.g.position;
  for (const n of sk.pantau) {
    const kena = sk.parts.some(a => a.n === n && Math.abs(p.x - a.x) < a.sx / 2 + 1 && Math.abs(p.z - a.z) < a.sz / 2 + 1
      && p.y < a.y + a.sy / 2 + .5 && p.y > a.y - a.sy / 2 - 5);
    if (kena && !sk.nempel.has(n)) sk.bingkai.contentWindow.postMessage({ sentuh: n }, "*");
    kena ? sk.nempel.add(n) : sk.nempel.delete(n);
  }
};
setInterval(() => { if (sk && !$("bengkel")) hentikanSkrip(); }, 500);

// ===== SCRIPT DI GAME PUBLISH =====
const adeganSkrip = adeganBaru;
adeganBaru = () => (sceneSk = adeganSkrip());
const mainSkrip = mainkan;
mainkan = async (id, p) => {
  await mainSkrip(id, p);
  if (!$("bengkel") || document.querySelector("#bengkel .atas")) return;
  const parts = p.parts || [], awal = p.setelan && p.setelan.void ? 0 : 1;
  const mesh = sceneSk.children.filter(c => c.isMesh).slice(awal, awal + parts.length);
  db.ref("skripPeta/" + id).get().then(s => {
    if (s.val() && s.val().s && $("bengkel")) mulaiSkrip(s.val().s, parts, mesh, () => {});
  }).catch(salah);
};
// ===================== TAHAP 3 + 4 - AI, STARTERGUI, STARTERPACK =====================
let guiSet = null, guiWaktu = 0;

const kotakPanel = () => {
  const w = el("div");
  w.style.cssText = "position:absolute;left:15%;top:8px;width:70%;max-height:92%;overflow:auto;background:#102638f7;padding:10px;border-radius:12px;display:grid;gap:6px;z-index:60";
  $("bengkel").append(w);
  return w;
};

// simpan, tutup editor, ubah data, lalu buka lagi
async function ubahMap(id, ubah) {
  await [...document.querySelector("#bengkel .atas").children].find(b => b.textContent === "✕").onclick();
  try { await ubah(); pesan("Berhasil"); } catch (e) { salah(e); }
  await bukaStudio(id);
}

// ===== TAHAP 3: CHAT AI GEMINI =====
const riwayatAI = {}, cadanganAI = {};
const ATURAN_CHAT = `Kamu asisten pembuat map game 3D, ramah, berbahasa Indonesia. Balas HANYA JSON:
{"pesan":"jawabanmu ke pengguna","aksi":"ngobrol","parts":[],"script":[]}
aksi: "ngobrol" untuk menjawab, menyapa, atau bertanya kalau permintaan belum jelas. "tambah" untuk menambah benda ke map. "ganti" untuk mengubah map yang sudah ada: parts dan script berisi SELURUH isi map setelah diubah.
Kalau diminta mengedit, menambah banyak, atau memperbaiki, pakai "ganti" dan pertahankan part lama beserta nilai "no"-nya. Jangan membuat map kedua.
Format part: {"nama":"Lantai","bentuk":"kotak","x":0,"y":0.5,"z":0,"sx":8,"sy":1,"sz":8,"warna":"#4fa3ff","cc":true}
x dan z antara -90 sampai 90, y titik tengah part, maksimal 150 part. Jarak lompat paling jauh 5, naik paling tinggi 2.5. bentuk "spawn" untuk titik awal.
Semua benda harus ada di parts supaya terlihat di editor. Script hanya untuk interaksi. Lava cukup satu lantai tipis bernama "Lava" di bawah rintangan (sy 0.5), pijakan memakai warna lain.
Script JavaScript: {"nama":"Lava","kode":"game.sentuh('Lava',()=>game.respawn())"}. Perintah: print, game.pesan(t), game.sentuh(nama,fn), game.warna(nama,hex), game.hilang(nama), game.muncul(nama), game.pindah(nama,x,y,z), game.respawn(), game.tiap(detik,fn), game.tunggu(detik,fn), game.terbang(detik), game.sword(), game.teleport(x,y,z).`;

async function tanyaGemini(key, isi) {
  const kirim = model => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ system_instruction: { parts: [{ text: ATURAN_CHAT }] }, contents: isi, generationConfig: { responseMimeType: "application/json" } })
  });
  let r = await kirim("gemini-3.8-flash");
  if ([404, 429, 503].includes(r.status)) r = await kirim("gemini-3.5-flash-lite");
  const h = await r.json();
  if (!r.ok) throw Error(r.status === 429 ? "Batas gratis habis, coba lagi nanti" : h.error?.message || "Gemini error");
  const t = h.candidates[0].content.parts.map(p => p.text || "").join("");
  return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
}

async function bacaMap(id) {
  const proyek = (await akun("proyek/" + id).get()).val() || { nama: "Map AI", parts: [] };
  const s = ((await db.ref("skripPeta/" + id).get()).val() || {}).s || [];
  return { proyek, parts: proyek.parts || [], s };
}
const tulisMap = (id, proyek, parts, s) => ubahMap(id, async () => {
  await akun("proyek/" + id).set({ ...proyek, parts, w: Date.now() });
  await db.ref("skripPeta/" + id).set({ d: uid, s });
});

async function pakaiHasil(id, hasil) {
  const { proyek, parts, s } = await bacaMap(id);
  const ganti = hasil.aksi === "ganti" && parts.length <= 150;
  const angka = (v, min, maks, asal) => v != null && Number.isFinite(+v) ? Math.max(min, Math.min(maks, +v)) : asal;
  const baru = (hasil.parts || []).slice(0, 150).map(a => {
    const lama = parts[a.no] || { ...partBaru(JENIS_PART.includes(a.bentuk) ? a.bentuk : "kotak"), w: "#a3a2a5" };
    return { ...lama,
      n: String(a.nama || lama.n).slice(0, 30),
      x: angka(a.x, -100, 100, lama.x), y: angka(a.y, -50, 200, lama.y), z: angka(a.z, -100, 100, lama.z),
      sx: angka(a.sx, .5, 200, lama.sx), sy: angka(a.sy, .5, 100, lama.sy), sz: angka(a.sz, .5, 200, lama.sz),
      w: /^#[0-9a-f]{6}$/i.test(a.warna) ? a.warna : lama.w, cc: a.cc == null ? lama.cc : !!a.cc };
  });
  const skrip = (hasil.script || []).slice(0, 10).map(a => ({ n: String(a.nama || "Script").slice(0, 30), f: "ServerScriptService", k: String(a.kode || "") }));
  if (!baru.length && !skrip.length) return;
  cadanganAI[id] = { parts, s };
  const skripBaru = ganti && skrip.length ? [...s.filter(x => x.f !== "ServerScriptService"), ...skrip] : [...s, ...skrip];
  await tulisMap(id, proyek, ganti && baru.length ? baru : [...parts, ...baru], skripBaru);
}

document.head.insertAdjacentHTML("beforeend", "<style>#pesan{z-index:99!important}</style>");

function panelAI(id) {
  const w = kotakPanel(), kunci = el("input"), isiChat = el("div"), ketik = el("input");
  const riwayat = riwayatAI[id] = riwayatAI[id] || [];
  kunci.type = "password"; kunci.placeholder = "API key Gemini kamu";
  kunci.value = localStorage.getItem("kunciGemini") || "";
  ketik.placeholder = "Tulis pesan ke AI";
  isiChat.style.cssText = "max-height:150px;overflow:auto;font-size:13px";
  const tampilChat = () => {
    isiChat.replaceChildren(...riwayat.map(m => el("p", (m.role === "user" ? "Kamu: " : "🤖 ") + m.teks)));
    isiChat.scrollTop = isiChat.scrollHeight;
  };
  const catat = teks => { riwayat.push({ role: "model", teks }); tampilChat(); };

  const kirim = el("button", "Kirim", "utama", async () => {
    const teks = ketik.value.trim(), key = kunci.value.trim();
    if (!key || !teks) return pesan("Isi API key dan pesan dulu");
    localStorage.setItem("kunciGemini", key);
    ketik.value = ""; riwayat.push({ role: "user", teks }); tampilChat();
    kirim.disabled = true; kirim.textContent = "AI sedang mengerjakan...";
    try {
      const { parts, s } = await bacaMap(id);
      const map = JSON.stringify({ parts: parts.slice(0, 150).map((d, no) => ({ no, nama: d.n, bentuk: d.b, x: d.x, y: d.y, z: d.z, sx: d.sx, sy: d.sy, sz: d.sz, warna: d.w, cc: d.cc })), script: s.map(x => ({ nama: x.n, kode: x.k })) });
      const isi = riwayat.slice(-9).map(m => ({ role: m.role, parts: [{ text: m.teks }] }));
      while (isi[0].role !== "user") isi.shift();
      isi[isi.length - 1].parts[0].text = "Isi map sekarang: " + map + "\nPesan: " + teks +
        "\n(Kalau ini permintaan membuat atau mengubah, isi parts SEKARANG di balasan ini. Jangan hanya berjanji.)";
      const hasil = await tanyaGemini(key, isi);
      catat(String(hasil.pesan || "Selesai").slice(0, 500));
      const jumlah = (hasil.parts || []).length;
      if (jumlah || (hasil.script || []).length) {
        await pakaiHasil(id, hasil);
        const total = (await bacaMap(id)).parts.length;
        catat("✅ AI mengirim " + jumlah + " part. Total part di map: " + total);
        return pesan("Diterapkan: " + jumlah + " part");
      }
      catat("⚠️ Tidak ada part yang dikirim, jadi map tidak berubah.");
    } catch (e) {
      catat("❌ Gagal: " + String(e.message).slice(0, 150));
    }
    kirim.disabled = false; kirim.textContent = "Kirim";
  });

  w.append(el("h3", "✨ Chat AI"), kunci,
    el("button", "Ambil API key", "", () => window.open("https://aistudio.google.com/apikey", "_blank")),
    isiChat, ketik, kirim,
    el("button", "↩ Batalkan perubahan AI", "", async () => {
      const c = cadanganAI[id];
      if (!c) return pesan("Belum ada perubahan");
      const { proyek } = await bacaMap(id);
      delete cadanganAI[id];
      await tulisMap(id, proyek, c.parts, c.s);
    }),
    el("button", "Tutup", "", () => w.remove()));
  tampilChat();
}

// ===== PERINTAH SCRIPT BARU: TERBANG, SWORD, TELEPORT =====
const DASAR_SK = `game.terbang = s => kirim({ t: "terbang", s });
game.sword = () => kirim({ t: "sword" });
game.teleport = (x, y, z) => kirim({ t: "teleport", x, y, z });`;
const mulaiAsli = mulaiSkrip;
mulaiSkrip = (kode, parts, mesh, log) => mulaiAsli(kode.length ? [{ n: "dasar", k: DASAR_SK }, ...kode] : kode, parts, mesh, log);
let waktuTerbang = 0;
addEventListener("message", e => {
  if (!sk || e.source !== sk.bingkai.contentWindow) return;
  const m = e.data || {};
  if (m.t === "sword") swPunya = true;
  if (m.t === "teleport" && sk.diri && [m.x, m.y, m.z].every(Number.isFinite)) sk.diri.set(m.x, m.y, m.z);
  if (m.t === "terbang") {
    izin = { ...izin, fly: true };
    clearTimeout(waktuTerbang);
    waktuTerbang = setTimeout(() => izin = { ...izin, fly: false }, Math.max(1, Math.min(120, +m.s || 10)) * 1000);
  }
});

// ===== TAHAP 4: PANEL STARTERGUI + STARTERPACK =====
function panelGui(id) {
  const w = kotakPanel(), gui = [...(guiSet.gui || [])];
  const isian = (ket, nilai) => { const i = el("input"); i.placeholder = ket; i.value = nilai || ""; return i; };
  const nm = isian("Nama (contoh: Tombol1)"), tx = isian("Tulisan"), x = isian("Posisi X 0-100", "50"), y = isian("Posisi Y 0-100", "20");
  const warna = el("input"); warna.type = "color"; warna.value = "#0a84ff";
  const simpanGui = baru => ubahMap(id, () => akun("setelan/" + id).update(baru));
  const tambah = tombol => () => {
    if (!nm.value.trim()) return pesan("Isi nama dulu");
    simpanGui({ gui: [...gui, { n: nm.value.trim().slice(0, 20), t: tx.value.slice(0, 40), x: Math.max(0, Math.min(100, +x.value || 0)), y: Math.max(0, Math.min(100, +y.value || 0)), w: warna.value, b: tombol }] });
  };
  w.append(el("h3", "🖼 StarterGui"), nm, tx, x, y, warna,
    el("button", "+ TextLabel", "", tambah(false)), el("button", "+ TextButton", "", tambah(true)),
    ...gui.map((g, i) => el("button", "🗑 " + g.n, "", () => simpanGui({ gui: gui.filter((_, j) => j !== i) }))),
    el("h3", "🎒 StarterPack"),
    el("button", guiSet.pedang ? "Sword untuk semua: YA" : "Sword untuk semua: TIDAK", "utama", () => simpanGui({ pedang: !guiSet.pedang })),
    el("button", "Tutup", "", () => w.remove()));
}

// ===== TOMBOL DI EDITOR =====
const studioGui = bukaStudio;
bukaStudio = async id => {
  guiSet = (await akun("setelan/" + id).get()).val() || {};
  await studioGui(id);
  const atas = document.querySelector("#bengkel .atas");
  if (atas) atas.append(el("button", "✨ AI", "", () => panelAI(id)), el("button", "🖼 GUI", "", () => panelGui(id)));
};

// ===== TAMPIL SAAT PLAY =====
const mainGui = mainkan;
mainkan = (id, p) => { guiSet = p.setelan || {}; return mainGui(id, p); };

const gerakGui = gerak;
gerak = (k, t, d) => {
  gerakGui(k, t, d);
  if (d.x !== undefined || !$("bengkel") || !guiSet) return;
  guiWaktu = Date.now();
  if (guiSet.pedang) swPunya = true;
  if ($("guiMain") || !(guiSet.gui || []).length) return;
  const lapis = el("div"); lapis.id = "guiMain";
  for (const g of guiSet.gui) {
    const e = el(g.b ? "button" : "div", g.t, "", g.b ? () => {
      if (sk) sk.bingkai.contentWindow.postMessage({ sentuh: "gui:" + g.n }, "*");
    } : null);
    e.style.cssText = `position:absolute;left:${g.x}%;top:${g.y}%;transform:translate(-50%,-50%);background:${g.w};color:#fff;padding:8px 14px;border-radius:8px`;
    lapis.append(e);
  }
  $("bengkel").append(lapis);
};
setInterval(() => { if ($("guiMain") && Date.now() - guiWaktu > 500) $("guiMain").remove(); }, 300);
// ===== PERBAIKAN KOTAK CHAT AI =====
document.head.insertAdjacentHTML("beforeend", `<style>
#bengkel div[style*="z-index: 60"]{grid-auto-rows:max-content}
#bengkel div[style*="font-size: 13px"]{min-height:90px;background:#0006;border-radius:8px;padding:4px 8px}
</style>`);        
// ===== PERBAIKAN GEMINI: BATAS WAKTU + HITUNG DETIK =====
tanyaGemini = async (key, isi) => {
  const badan = JSON.stringify({ system_instruction: { parts: [{ text: ATURAN_CHAT }] }, contents: isi, generationConfig: { responseMimeType: "application/json" } });
  let galat = "";
  for (const model of ["gemini-3.5-flash-lite", "gemini-3.8-flash"]) {
    const stop = new AbortController();
    let detik = 0;
    const jam = setInterval(() => {
      const b = [...document.querySelectorAll("#bengkel button")].find(x => x.textContent.startsWith("AI "));
      if (b) b.textContent = "AI " + model + " bekerja... " + (++detik) + " detik";
      if (detik >= 60) stop.abort();
    }, 1000);
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", signal: stop.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: badan
      });
      const h = await r.json();
      if (!r.ok) throw Error(r.status + " " + (h.error?.message || "Gemini error"));
      const t = h.candidates[0].content.parts.map(p => p.text || "").join("");
      return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
    } catch (e) {
      galat = model + ": " + (e.name === "AbortError" ? "tidak membalas 60 detik" : e.message);
    } finally {
      clearInterval(jam);
    }
  }
  throw Error(galat);
};
// ===== PERBAIKAN GEMINI: COBA BEBERAPA MODEL =====
tanyaGemini = async (key, isi) => {
  const badan = JSON.stringify({ system_instruction: { parts: [{ text: ATURAN_CHAT }] }, contents: isi, generationConfig: { responseMimeType: "application/json" } });
  const model = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"];
  const tulis = t => {
    const b = [...document.querySelectorAll("#bengkel button")].find(x => x.textContent.startsWith("AI "));
    if (b) b.textContent = t;
  };
  const galat = {};
  for (let putaran = 1; putaran <= 2; putaran++) {
    for (const m of model) {
      const stop = new AbortController(), batas = setTimeout(() => stop.abort(), 45000);
      tulis("AI mencoba " + m + " (putaran " + putaran + ")");
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: "POST", signal: stop.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: badan
        });
        const h = await r.json();
        if (!r.ok) throw Error(r.status + " " + (h.error?.message || "Gemini error"));
        const t = h.candidates[0].content.parts.map(p => p.text || "").join("");
        return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
      } catch (e) {
        galat[m] = e.name === "AbortError" ? "kelamaan" : e.message.slice(0, 40);
      } finally {
        clearTimeout(batas);
      }
    }
    if (putaran === 1) { tulis("AI menunggu server, sebentar..."); await new Promise(ok => setTimeout(ok, 8000)); }
  }
  throw Error(Object.entries(galat).map(([m, e]) => m.replace("gemini-", "") + ": " + e).join(" | "));
};
// ===================== SCRIPT SERBA BISA =====================
let idMapSk = "", cepatSk = 1, lompatSk = 1, mobilSk = 0;

const DASAR_SERBA = `
const S = game.stat = SIMPANAN;
const ubah = () => kirim({ t: "stat", v: S });
game.jumlah = n => S[n] || 0;
game.tambah = (n, j = 1) => { if (/roxut|card/i.test(n)) return print("Roxut dan Card tidak boleh"); S[n] = game.jumlah(n) + j; ubah(); };
game.koin = j => game.tambah("Koin", j);
game.beli = (harga, mata = "Koin") => { if (game.jumlah(mata) < harga) return false; game.tambah(mata, -harga); return true; };
game.jual = (barang, harga) => { const n = game.jumlah(barang); if (n) { S[barang] = 0; game.koin(n * harga); } return n; };
game.kecepatan = v => kirim({ t: "cepat", v });
game.lompat = v => kirim({ t: "lompat", v });
game.mobil = v => kirim({ t: "mobil", v });
game.darah = v => kirim({ t: "darah", v });
game.buat = (n, x, y, z, sx, sy, sz, w) => kirim({ t: "buat", n, x, y, z, sx, sy, sz, w });
game.tombol = (label, f) => { daftar["btn:" + label] = [f]; kirim({ t: "tombol", v: label }); };
game.hapusTombol = label => kirim({ t: "hapusTombol", v: label });
ubah();`;

const bacaSimpanan = () => { try { return JSON.parse(localStorage.getItem("skor_" + idMapSk)) || {}; } catch { return {}; } };

const hentiAsli = hentikanSkrip;
hentikanSkrip = () => {
  if (sk) (sk.baru || []).forEach(m => m.parent && m.parent.remove(m));
  ["statSk", "tombolSk"].forEach(x => { if ($(x)) $(x).remove(); });
  cepatSk = lompatSk = 1; mobilSk = 0;
  hentiAsli();
};
const mulaiSerba = mulaiSkrip;
mulaiSkrip = (kode, parts, mesh, log) => {
  const dasar = { n: "serba", k: "const SIMPANAN = " + JSON.stringify(bacaSimpanan()) + ";" + DASAR_SERBA };
  mulaiSerba(kode.length ? [dasar, ...kode] : kode, parts, mesh, log);
};

const mainSerba = mainkan;
mainkan = (id, p) => { idMapSk = id; return mainSerba(id, p); };
const studioSerba = bukaStudio;
bukaStudio = id => { idMapSk = id; return studioSerba(id); };

addEventListener("message", e => {
  if (!sk || e.source !== sk.bingkai.contentWindow || !$("bengkel")) return;
  const m = e.data || {}, batas = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
  if (m.t === "cepat") cepatSk = batas(m.v, .2, 5);
  if (m.t === "lompat") lompatSk = batas(m.v, .2, 5);
  if (m.t === "mobil") mobilSk = m.v ? 1 : 0;
  if (m.t === "darah") {
    swHp = batas(swHp + (+m.v || 0), 0, 100); isiDarah();
    if (!swHp) { swHp = 100; keSpawnSk(); isiDarah(); }
  }
  if (m.t === "stat") {
    localStorage.setItem("skor_" + idMapSk, JSON.stringify(m.v));
    if (!$("statSk")) {
      const h = el("div"); h.id = "statSk";
      h.style.cssText = "position:absolute;left:10px;top:70px;background:#000a;color:#fff;padding:6px 10px;border-radius:8px;white-space:pre";
      $("bengkel").append(h);
    }
    $("statSk").textContent = Object.entries(m.v || {}).slice(0, 8).map(([n, j]) => n + ": " + j).join("\n");
    $("statSk").classList.toggle("sembunyi", !$("statSk").textContent);
  }
  if (m.t === "tombol") {
    if (!$("tombolSk")) {
      const h = el("div"); h.id = "tombolSk";
      h.style.cssText = "position:absolute;left:50%;transform:translateX(-50%);top:10px;display:flex;gap:6px";
      $("bengkel").append(h);
    }
    const label = String(m.v).slice(0, 20);
    if (![...$("tombolSk").children].some(b => b.textContent === label))
      $("tombolSk").append(el("button", label, "utama", () => sk && sk.bingkai.contentWindow.postMessage({ sentuh: "btn:" + label }, "*")));
  }
  if (m.t === "hapusTombol" && $("tombolSk")) [...$("tombolSk").children].forEach(b => { if (b.textContent === String(m.v)) b.remove(); });
  if (m.t === "buat") {
    sk.baru = sk.baru || [];
    if (sk.baru.length >= 200) return;
    const d = { ...partBaru("kotak"), n: String(m.n || "Part").slice(0, 30), x: batas(m.x, -100, 100), y: batas(m.y, -50, 200), z: batas(m.z, -100, 100),
      sx: batas(m.sx || 4, .5, 100), sy: batas(m.sy || 1, .5, 100), sz: batas(m.sz || 4, .5, 100), w: /^#[0-9a-f]{6}$/i.test(m.w) ? m.w : "#ffd54a", cc: true };
    const o = new THREE.Mesh(geoPart(d.b), new THREE.MeshLambertMaterial({ color: d.w }));
    o.userData = d; o.position.set(d.x, d.y, d.z); o.scale.set(d.sx, d.sy, d.sz);
    ((sk.mesh[0] && sk.mesh[0].parent) || sceneSk).add(o);
    sk.baru.push(o); sk.parts.push(d); sk.mesh.push(o); sk.cc.push(true);
  }
});

// ===== KECEPATAN, LOMPAT, MOBIL =====
function buatMobil() {
  const g = new THREE.Group();
  const kotak = (w, h, p, warna, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), new THREE.MeshLambertMaterial({ color: warna }));
    m.position.set(x, y, z); g.add(m);
  };
  kotak(3.6, 1, 5.5, "#e53935", 0, 1.1, 0);
  for (const x of [-1.9, 1.9]) for (const z of [-1.8, 1.8]) kotak(.5, 1.3, 1.3, "#222222", x, .65, z);
  return g;
}
const gerakSerba = gerak;
gerak = (k, t, d) => {
  gerakSerba(k, t, d);
  if (d.x === undefined) {
    d.c = sk && mobilSk ? 1 : 0;
    if (sk && $("bengkel")) {
      const p = k.g.position, l = sk.lalu;
      if (l && Math.abs(p.x - l.x) < 2 && Math.abs(p.z - l.z) < 2) {
        const f = mobilSk ? Math.max(2.5, cepatSk) : cepatSk;
        const x = p.x + (p.x - l.x) * (f - 1), z = p.z + (p.z - l.z) * (f - 1);
        const tembok = sk.parts.some(a => a.cc && Math.abs(x - a.x) < a.sx / 2 + .7 && Math.abs(z - a.z) < a.sz / 2 + .7
          && p.y < a.y + a.sy / 2 - .8 && p.y + 4.8 > a.y - a.sy / 2);
        if (!tembok) { p.x = x; p.z = z; }
        if (p.y > l.y && p.y - l.y < 2) p.y += (p.y - l.y) * (lompatSk - 1);
      }
      sk.lalu = p.clone();
    }
  }
  if (d.c && !k.mobil) { k.mobil = buatMobil(); k.g.add(k.mobil); }
  if (k.mobil) k.mobil.visible = !!d.c;
};

// ===== AI DIAJARI PERINTAH BARU =====
const tanyaSerba = tanyaGemini;
tanyaGemini = (key, isi) => {
  isi[isi.length - 1].parts[0].text += `
Perintah script tambahan: game.koin(jumlah), game.tambah(nama,jumlah), game.jumlah(nama), game.beli(harga) hasilnya true/false, game.jual(barang,hargaSatuan), game.kecepatan(kali), game.lompat(kali), game.mobil(true/false), game.darah(plusMinus), game.buat(nama,x,y,z,sx,sy,sz,warna), game.tombol(label,fn), game.hapusTombol(label). Stat tersimpan otomatis. Dilarang membuat Roxut atau Card. Gabungkan logika satu game dalam satu script.`;
  return tanyaSerba(key, isi);
};
// ===================== SCRIPT PAKET 2 =====================
const DASAR_2 = `
const cmd = (t, o = {}) => kirim({ t, ...o });
game.gerak = (n, x, y, z, s = 1) => cmd("geser", { n, x, y, z, s });
game.putar = (n, v = 1) => cmd("putar", { n, v });
game.ukuran = (n, x, y, z) => cmd("ukuran", { n, x, y, z });
game.transparan = (n, v) => cmd("bening", { n, v });
game.tembus = (n, v = true) => cmd("tembus", { n, v });
game.langit = w => cmd("langit", { w });
game.judul = v => cmd("judul", { v });
game.bunyi = (dari = 600, ke = 900, lama = .3) => cmd("bunyi", { dari, ke, lama });
game.besar = v => cmd("besar", { v });
game.checkpoint = () => cmd("cp");
game.acak = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
game.dekat = (n, label, f) => { daftar["dekat:" + n] = [f]; cmd("prompt", { n, label }); };
game.npc = (n, x, z, laju = 6, sakit = 10, mati) => { daftar["mati:" + n] = mati ? [mati] : []; cmd("npc", { n, x, z, laju, sakit }); };
game.hapusNpc = n => cmd("hapusNpc", { n });
game.hitungMundur = (s, f) => { const j = setInterval(() => { game.judul("⏱ " + s); if (--s < 0) { clearInterval(j); if (f) f(); } }, 1000); };`;

const mulai2 = mulaiSkrip;
mulaiSkrip = (kode, parts, mesh, log) => mulai2(kode.length ? [{ n: "paket2", k: DASAR_2 }, ...kode] : kode, parts, mesh, log);

const henti2 = hentikanSkrip;
hentikanSkrip = () => {
  if (sk && sk.langitAsli && sceneSk.background) sceneSk.background.copy(sk.langitAsli);
  if (sk && sk.badan) sk.badan.scale.set(1, 1, 1);
  if (sk) sk.mesh.forEach(o => { if (o) o.material.opacity = 1; });
  ["promptSk", "judulSk"].forEach(x => { if ($(x)) $(x).remove(); });
  henti2();
};
const spawn2 = keSpawnSk;
keSpawnSk = () => sk.cp && sk.diri ? sk.diri.copy(sk.cp) : spawn2();
const kirimSk = nama => sk && sk.bingkai.contentWindow.postMessage({ sentuh: nama }, "*");

function buatNpc() {
  const g = new THREE.Group();
  const kotak = (w, h, p, warna, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), new THREE.MeshLambertMaterial({ color: warna }));
    m.position.set(x, y, 0); g.add(m);
  };
  kotak(2, 2, 1, "#2e7d32", 0, 2.8); kotak(1.3, 1.3, 1.3, "#81c784", 0, 4.5);
  kotak(.8, 1.8, .8, "#33475b", -.5, .9); kotak(.8, 1.8, .8, "#33475b", .5, .9);
  return g;
}

addEventListener("message", e => {
  if (!sk || e.source !== sk.bingkai.contentWindow || !$("bengkel")) return;
  const m = e.data || {}, n = String(m.n || ""), batas = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
  const semua = f => sk.parts.forEach((d, i) => { if (d.n === n && sk.mesh[i]) f(d, sk.mesh[i], i); });
  sk.anim = sk.anim || []; sk.npc = sk.npc || {}; sk.prompt = sk.prompt || {};
  if (m.t === "geser") semua((d, o) => sk.anim.push({ d, o, dari: o.position.clone(), ke: new THREE.Vector3(batas(m.x, -200, 200), batas(m.y, -50, 300), batas(m.z, -200, 200)), lama: batas(m.s, .1, 60) * 1000, mulai: performance.now() }));
  if (m.t === "putar") semua((d, o) => o.userData.laju = batas(m.v, -10, 10));
  if (m.t === "ukuran") semua((d, o) => { d.sx = batas(m.x, .5, 200); d.sy = batas(m.y, .5, 100); d.sz = batas(m.z, .5, 200); o.scale.set(d.sx, d.sy, d.sz); });
  if (m.t === "bening") semua((d, o) => { o.material.transparent = true; o.material.opacity = 1 - batas(m.v, 0, 1); });
  if (m.t === "tembus") semua((d, o, i) => d.cc = m.v ? false : sk.cc[i]);
  if (m.t === "langit" && /^#[0-9a-f]{6}$/i.test(m.w) && sceneSk.background) {
    sk.langitAsli = sk.langitAsli || sceneSk.background.clone(); sceneSk.background.set(m.w);
  }
  if (m.t === "judul") {
    if (!$("judulSk")) {
      const h = el("div"); h.id = "judulSk";
      h.style.cssText = "position:absolute;left:0;right:0;top:28%;text-align:center;font-size:28px;font-weight:bold;color:#fff;text-shadow:0 2px 6px #000;pointer-events:none";
      $("bengkel").append(h);
    }
    $("judulSk").textContent = String(m.v).slice(0, 60);
    clearTimeout(sk.jamJudul); sk.jamJudul = setTimeout(() => { if ($("judulSk")) $("judulSk").remove(); }, 2500);
  }
  if (m.t === "bunyi" && typeof bunyi === "function") bunyi(batas(m.dari, 50, 3000), batas(m.ke, 50, 3000), batas(m.lama, .05, 2), "triangle", .15);
  if (m.t === "besar" && sk.badan) sk.badan.scale.setScalar(batas(m.v, .3, 4));
  if (m.t === "cp" && sk.diri) sk.cp = sk.diri.clone();
  if (m.t === "prompt") sk.prompt[n] = String(m.label || "Tekan").slice(0, 20);
  if (m.t === "hapusNpc" || m.t === "npc") { if (sk.npc[n]) { sk.npc[n].o.parent.remove(sk.npc[n].o); delete sk.npc[n]; } }
  if (m.t === "npc" && Object.keys(sk.npc).length < 20) {
    const o = buatNpc(); o.position.set(batas(m.x, -100, 100), 0, batas(m.z, -100, 100));
    sceneSk.add(o); (sk.baru = sk.baru || []).push(o);
    sk.npc[n] = { o, laju: batas(m.laju, 1, 20), sakit: batas(m.sakit, 0, 50), nyawa: 3, jeda: 0 };
  }
});

// ===== JALAN TIAP FRAME =====
const gerak2 = gerak;
gerak = (k, t, d) => {
  gerak2(k, t, d);
  if (!sk || d.x !== undefined || !$("bengkel")) return;
  const dt = Math.min((t - (sk.t || t)) / 1000, .05); sk.t = t;
  sk.badan = k.g; sk.diri = k.g.position;
  const p = sk.diri;
  sk.anim = (sk.anim || []).filter(a => {
    const f = Math.min((performance.now() - a.mulai) / a.lama, 1);
    a.o.position.lerpVectors(a.dari, a.ke, f);
    a.d.x = a.o.position.x; a.d.y = a.o.position.y; a.d.z = a.o.position.z;
    return f < 1;
  });
  sk.mesh.forEach(o => { if (o && o.userData.laju) o.rotation.y += o.userData.laju * dt; });

  const tebas = sk.tebas !== undefined && sk.tebas !== swTebas; sk.tebas = swTebas;
  for (const [n, z] of Object.entries(sk.npc || {})) {
    const dx = p.x - z.o.position.x, dz = p.z - z.o.position.z, jarak = Math.hypot(dx, dz);
    if (jarak > 2 && jarak < 60) { z.o.position.x += dx / jarak * z.laju * dt; z.o.position.z += dz / jarak * z.laju * dt; z.o.rotation.y = Math.atan2(dx, dz); }
    if (jarak <= 2.5 && Math.abs(p.y - z.o.position.y) < 4 && t > z.jeda) {
      z.jeda = t + 1000;
      swHp = Math.max(0, swHp - z.sakit);
      if (!swHp) { swHp = 100; keSpawnSk(); }
      isiDarah();
    }
    if (tebas && jarak < 6 && --z.nyawa <= 0) { z.o.parent.remove(z.o); delete sk.npc[n]; kirimSk("mati:" + n); }
  }

  const dekat = Object.keys(sk.prompt || {}).find(n => sk.parts.some(a => a.n === n && Math.hypot(p.x - a.x, p.z - a.z) < Math.max(a.sx, a.sz) / 2 + 3 && Math.abs(p.y - a.y) < a.sy / 2 + 6));
  if ($("promptSk") && $("promptSk").dataset.n !== dekat) $("promptSk").remove();
  if (dekat && !$("promptSk")) {
    const b = el("button", sk.prompt[dekat], "utama", () => kirimSk("dekat:" + dekat));
    b.id = "promptSk"; b.dataset.n = dekat;
    b.style.cssText = "position:absolute;left:50%;transform:translateX(-50%);bottom:140px";
    $("bengkel").append(b);
  }
};

// ===== AI DIAJARI PAKET 2 =====
const tanya2 = tanyaGemini;
tanyaGemini = (key, isi) => {
  isi[isi.length - 1].parts[0].text += `
Perintah lain: game.gerak(nama,x,y,z,detik) geser halus, game.putar(nama,laju), game.ukuran(nama,x,y,z), game.transparan(nama,0sampai1), game.tembus(nama,true), game.langit(hex), game.judul(teks), game.bunyi(dari,ke,detik), game.besar(kali) ukuran pemain, game.checkpoint(), game.acak(a,b), game.dekat(namaPart,label,fn) tombol muncul saat dekat, game.npc(nama,x,z,laju,sakit,saatMati) musuh pengejar yang mati setelah 3 tebasan, game.hapusNpc(nama), game.hitungMundur(detik,fn). Sword diberikan dengan game.sword().`;
  return tanya2(key, isi);
};
// ===================== SCRIPT PAKET 3: GLOBAL SERVER =====================
const DASAR_3 = `
let G = {}; const pantau = {};
const c3 = (t, o = {}) => kirim({ t, ...o });
game.saya = NAMA;
game.set = (k, v) => { G[k] = v; c3("set", { k, v }); };
game.get = (k, awal = null) => k in G ? G[k] : awal;
game.saatBerubah = (k, f) => { pantau[k] = f; };
game.klaim = n => { const k = "base:" + n; if (G[k] && G[k] !== game.saya) return false; game.set(k, game.saya); return true; };
game.pemilik = n => game.get("base:" + n);
game.umumkan = v => c3("set", { k: "umum", v: game.saya + ": " + v });
game.papan = stat => game.tiap(3, () => { c3("set", { k: "skor:" + game.saya, v: game.jumlah(stat) }); c3("papan"); });
game.taruh = w => c3("taruh", { w });
game.hapusBlok = () => c3("hapusBlok");
game.firstPerson = v => c3("fp", { v });
game.duduk = v => c3("duduk", { v });
game.spawnDi = n => c3("spawnDi", { n });
game.tulisan = (n, v) => c3("tulisan", { n, v });
game.teks = (id, v, x = 50, y = 15, w = "#ffffff") => c3("teks", { id, v, x, y, w });
game.teksJalan = v => c3("jalan", { v });
addEventListener("message", e => {
  if (!e.data.global) return;
  const lama = G; G = e.data.global;
  for (const k in pantau) if (lama[k] !== G[k]) pantau[k](G[k]);
});
c3("gabung");`;

const mulai3 = mulaiSkrip;
mulaiSkrip = (kode, parts, mesh, log) => mulai3(kode.length ? [{ n: "paket3", k: "const NAMA = " + JSON.stringify(saya.display || nama) + ";" + DASAR_3 }, ...kode] : kode, parts, mesh, log);

const henti3 = hentikanSkrip;
hentikanSkrip = () => {
  if (sk) {
    if (sk.refG) { sk.refG.off(); sk.refG.child(uid).remove(); }
    if (sk.badan) sk.badan.visible = true;
    Object.values(sk.blok || {}).forEach(o => o.parent && o.parent.remove(o));
  }
  if (sceneSk) sceneSk.onBeforeRender = () => {};
  ["teksSk", "papanSk"].forEach(x => { if ($(x)) $(x).remove(); });
  henti3();
};

function lapisTeks() {
  if (!$("teksSk")) {
    const h = el("div"); h.id = "teksSk";
    h.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
    $("bengkel").append(h);
  }
  return $("teksSk");
}
function spriteTeks(teks) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 96;
  const x = c.getContext("2d");
  x.font = "bold 48px sans-serif"; x.textAlign = "center"; x.lineWidth = 8; x.strokeStyle = "#000"; x.fillStyle = "#fff";
  x.strokeText(teks, 256, 64); x.fillText(teks, 256, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.set(12, 2.25, 1);
  return s;
}

// ===== SINKRON SEMUA PEMAIN =====
function gabungServer() {
  const s = sk;
  s.refG = db.ref("dunia/peta_" + idMapSk + "_g");
  s.refG.child(uid).onDisconnect().remove();
  s.blok = {};
  s.refG.on("value", snap => {
    if (sk !== s) return;
    const semua = {};
    Object.values(snap.val() || {}).forEach(o => Object.entries(o).forEach(([k, d]) => { if (!semua[k] || d.w > semua[k].w) semua[k] = d; }));
    const G = {};
    for (const [k, d] of Object.entries(semua)) G[k] = d.v;
    s.G = G;
    s.bingkai.contentWindow.postMessage({ global: G }, "*");
    // blok buatan pemain
    for (const [k, v] of Object.entries(G)) {
      if (!k.startsWith("blok_") || s.blok[k] || !Array.isArray(v) || !v.slice(0, 3).every(Number.isFinite)) continue;
      const d = { ...partBaru("kotak"), n: "Blok", x: v[0], y: v[1], z: v[2], sx: 4, sy: 4, sz: 4, cc: true, w: /^#[0-9a-f]{6}$/i.test(v[3]) ? v[3] : "#ffb300" };
      const o = new THREE.Mesh(geoPart(d.b), new THREE.MeshLambertMaterial({ color: d.w }));
      o.position.set(d.x, d.y, d.z); o.scale.set(4, 4, 4); o.userData = d;
      ((s.mesh[0] && s.mesh[0].parent) || sceneSk).add(o);
      s.blok[k] = o; s.parts.push(d); s.mesh.push(o); s.cc.push(true);
    }
    for (const k in s.blok) if (!(k in G)) {
      const o = s.blok[k], i = s.mesh.indexOf(o);
      o.parent.remove(o); s.parts.splice(i, 1); s.mesh.splice(i, 1); s.cc.splice(i, 1); delete s.blok[k];
    }
  }, salah);
}
const tulisG = (k, v) => sk.refG && sk.refG.child(uid).child(String(k).replace(/[.#$\[\]\/]/g, "_").slice(0, 60))
  .set({ v: typeof v === "string" ? v.slice(0, 80) : v, w: firebase.database.ServerValue.TIMESTAMP }).catch(salah);

addEventListener("message", e => {
  if (!sk || e.source !== sk.bingkai.contentWindow || !$("bengkel")) return;
  const m = e.data || {}, teks = String(m.v ?? "").slice(0, 60);
  if (m.t === "gabung" && !sk.refG) gabungServer();
  if (m.t === "set" && ["string", "number", "boolean"].includes(typeof m.v)) tulisG(m.k, m.v);
  if (m.t === "taruh" && sk.diri && sk.refG) {
    const a = sk.arah || 0, p = sk.diri, bulat = v => Math.round(v / 4) * 4;
    sk.nBlok = ((sk.nBlok || 0) + 1) % 50;
    tulisG("blok_" + uid + "_" + sk.nBlok, [bulat(p.x + Math.sin(a) * 5), Math.max(0, bulat(p.y)) + 2, bulat(p.z + Math.cos(a) * 5), String(m.w || "#ffb300")]);
  }
  if (m.t === "hapusBlok" && sk.refG) Object.keys(sk.blok).filter(k => k.startsWith("blok_" + uid)).forEach(k => sk.refG.child(uid).child(k).remove());
  if (m.t === "fp") sk.fp = !!m.v;
  if (m.t === "duduk") sk.duduk = !!m.v;
  if (m.t === "spawnDi") {
    const a = sk.parts.find(d => d.n === String(m.n));
    if (a && sk.diri) { sk.diri.set(a.x, a.y + a.sy / 2 + .1, a.z); sk.cp = sk.diri.clone(); }
  }
  if (m.t === "tulisan") {
    sk.label = sk.label || {};
    const n = String(m.n);
    if (sk.label[n]) sk.label[n].parent.remove(sk.label[n]);
    const s = sk.label[n] = spriteTeks(teks);
    sceneSk.add(s); (sk.baru = sk.baru || []).push(s);
  }
  if (m.t === "teks") {
    const id = "t_" + String(m.id).slice(0, 20), lapis = lapisTeks();
    let x = [...lapis.children].find(c => c.dataset.id === id);
    if (!x) { x = el("div"); x.dataset.id = id; lapis.append(x); }
    x.textContent = teks;
    x.style.cssText = `position:absolute;left:${+m.x || 0}%;top:${+m.y || 0}%;transform:translate(-50%,-50%);font-weight:bold;text-shadow:0 1px 4px #000;color:${/^#[0-9a-f]{6}$/i.test(m.w) ? m.w : "#ffffff"}`;
  }
  if (m.t === "jalan") {
    const x = el("div", teks);
    x.style.cssText = "position:absolute;top:58px;white-space:nowrap;font-weight:bold;font-size:18px;color:#ffd54a;text-shadow:0 1px 4px #000";
    lapisTeks().append(x);
    x.animate([{ left: "100%" }, { left: "-60%" }], { duration: 9000 }).onfinish = () => x.remove();
  }
  if (m.t === "papan" && sk.G) {
    if (!$("papanSk")) {
      const h = el("div"); h.id = "papanSk";
      h.style.cssText = "position:absolute;right:10px;top:60px;background:#000a;color:#fff;padding:6px 10px;border-radius:8px;white-space:pre;font-size:12px";
      $("bengkel").append(h);
    }
    $("papanSk").textContent = "🏆 Papan Skor\n" + Object.entries(sk.G).filter(([k]) => k.startsWith("skor:"))
      .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k.slice(5) + ": " + v).join("\n");
  }
});

// ===== DUDUK, FIRST PERSON, TULISAN, PENGUMUMAN =====
const gerak3 = gerak;
gerak = (k, t, d) => {
  if (d.x === undefined) d.q = sk && sk.duduk ? 1 : 0;
  gerak3(k, t, d);
  if (d.q && !d.j) { k.kaki.forEach(a => a.rotation.x = -1.57); k.b.position.y = -1.2; }
  if (!sk || d.x !== undefined || !$("bengkel")) return;
  if (!d.u) sk.arah = k.g.rotation.y;
  if (d.j) sk.duduk = false;
  k.g.visible = !sk.fp;
  for (const [n, s] of Object.entries(sk.label || {})) {
    const a = sk.parts.find(x => x.n === n);
    if (a) s.position.set(a.x, a.y + a.sy / 2 + 2, a.z);
  }
  if (sk.G && sk.G.umum && sk.G.umum !== sk.umum) {
    sk.umum = sk.G.umum;
    pesan("📢 " + String(sk.umum).slice(0, 80));
  }
  sceneSk.onBeforeRender = (r, sc, kam) => {
    if (!sk || !sk.fp) return;
    const p = k.g.position, a = Math.atan2(kam.position.x - p.x, kam.position.z - p.z);
    kam.position.set(p.x, p.y + 4.8, p.z);
    kam.lookAt(p.x - Math.sin(a) * 10, p.y + 4.3, p.z - Math.cos(a) * 10);
    kam.updateMatrixWorld();
  };
};

// ===== AI DIAJARI PAKET 3 =====
const tanya3 = tanyaGemini;
tanyaGemini = (key, isi) => {
  isi[isi.length - 1].parts[0].text += `
Perintah global (terlihat semua pemain): game.set(kunci,nilai), game.get(kunci,awal), game.saatBerubah(kunci,fn), game.klaim(namaBase) hasil true/false, game.pemilik(namaBase), game.umumkan(teks), game.papan(namaStat) papan skor, game.taruh(hex) taruh blok di depan, game.hapusBlok(), game.saya nama pemain. Lainnya: game.firstPerson(true), game.duduk(true), game.spawnDi(namaPart), game.tulisan(namaPart,teks), game.teks(id,teks,x,y,hex), game.teksJalan(teks).`;
  return tanya3(key, isi);
};
// ===================== OTAK AI: DESAINER GAME =====================
const ATURAN_PRO = `Kamu desainer game 3D profesional. Balas HANYA JSON:
{"pesan":"...","aksi":"ngobrol|tambah|ganti","parts":[],"script":[{"nama":"Game","kode":"..."}]}
Kalau permintaan belum jelas, "ngobrol" dan tanya. Kalau membuat game baru atau mengubah, pakai "ganti" dengan SELURUH isi map (pertahankan "no" part lama) dan SELURUH logika dalam SATU script.
Part: {"nama":"","bentuk":"kotak","x":0,"y":0,"z":0,"sx":1,"sy":1,"sz":1,"warna":"#rrggbb","cc":true}. y = titik tengah. bentuk "spawn" untuk awal. x,z -90..90. Maks 150.
Fisika: lompat maks naik 2.5, maks jarak antar tepi pijakan 5.

STANDAR WAJIB:
- Jangan pernah membuat game sederhana. Minimal 50 part, tema warna konsisten, ada dekorasi, gerbang start dan finish, checkpoint tiap tahap, judul, hadiah koin, dan akhir yang jelas.
- Obby minimal 6 tahap BERBEDA: lompatan zigzag, laser berkedip, platform bergerak, balok berputar, jembatan menghilang, jalan sempit, tangga naik. Kesulitan naik bertahap.
- Game ronde minimal 5 ronde: hitung mundur, jumlah dan kecepatan musuh naik, jeda antar ronde, menang di akhir, arena bertembok dengan penghalang.
- Setiap nama part yang dipakai script HARUS ada di parts. Part yang digerakkan harus bernama unik (Geser1, Geser2), karena perintah berlaku untuk semua part bernama sama.
- Bahaya (laser, lava) cc false untuk laser. Mematikan laser dengan game.pindah ke y=-40, JANGAN game.hilang, karena part tersembunyi masih kena sentuh.

Perintah: print, game.pesan(t), game.judul(t), game.sentuh(nama,fn), game.respawn(), game.checkpoint(), game.tiap(detik,fn), game.tunggu(detik,fn), game.pindah(n,x,y,z), game.gerak(n,x,y,z,detik), game.putar(n,laju), game.warna(n,hex), game.hilang(n), game.muncul(n), game.tembus(n,bool), game.transparan(n,0..1), game.ukuran(n,x,y,z), game.koin(j), game.tambah(nama,j), game.jumlah(nama), game.beli(harga), game.jual(barang,harga), game.tombol(label,fn), game.dekat(part,label,fn), game.teks(id,t,x,y,hex), game.tulisan(part,t), game.teksJalan(t), game.hitungMundur(detik,fn), game.acak(a,b), game.sword(), game.npc(nama,x,z,laju,sakit,saatMati), game.hapusNpc(nama), game.darah(n), game.kecepatan(k), game.lompat(k), game.mobil(bool), game.terbang(detik), game.teleport(x,y,z), game.langit(hex), game.bunyi(dari,ke,detik), game.klaim(base), game.spawnDi(part), game.umumkan(t), game.papan(stat). Dilarang membuat Roxut atau Card.

CONTOH pola (kembangkan, jangan disalin mentah):
['Lava','Laser1','Laser2'].forEach(n=>game.sentuh(n,()=>game.respawn()));
let on=true; game.tiap(2,()=>{on=!on; game.pindah('Laser1',0,on?6:-40,20);});
let k=false; game.tiap(3,()=>{k=!k; game.gerak('Geser1',k?6:-6,5,40,2.5);});
game.putar('Balok1',2); game.sentuh('CP1',()=>{game.checkpoint();game.judul('Checkpoint 1');});
Ronde: let r=0,sisa=0; function ronde(){r++; if(r>5){game.judul('MENANG!');return;} game.judul('Ronde '+r); sisa=2+r*2; for(let i=0;i<sisa;i++){game.npc('Z'+r+'_'+i,game.acak(-30,30),game.acak(20,50),4+r,8,()=>{game.koin(10); if(--sisa===0) game.tunggu(4,ronde);});}} game.sword(); game.judul('Pegang pedang!'); game.tunggu(5,ronde);`;

tanyaGemini = async (key, isi) => {
  const badan = JSON.stringify({ system_instruction: { parts: [{ text: ATURAN_PRO }] }, contents: isi,
    generationConfig: { responseMimeType: "application/json", maxOutputTokens: 32768 } });
  const tulis = t => {
    const b = [...document.querySelectorAll("#bengkel button")].find(x => x.textContent.startsWith("AI "));
    if (b) b.textContent = t;
  };
  let galat = "";
  for (const m of ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite"]) {
    const stop = new AbortController(), batas = setTimeout(() => stop.abort(), 150000);
    tulis("AI " + m + " sedang mendesain...");
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST", signal: stop.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: badan
      });
      const h = await r.json();
      if (!r.ok) throw Error(r.status + " " + (h.error?.message || "Gemini error"));
      const t = h.candidates[0].content.parts.map(p => p.text || "").join("");
      const hasil = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
      if (m.includes("lite")) hasil.pesan = "(Server penuh, dibuat model ringan) " + (hasil.pesan || "");
      return hasil;
    } catch (e) {
      galat = e.name === "AbortError" ? "Gemini kelamaan" : e.message.slice(0, 120);
      await new Promise(ok => setTimeout(ok, 4000));
    } finally {
      clearTimeout(batas);
    }
  }
  throw Error(galat);
};
// ===================== GENERATOR OBBY 100 STAGE + CHECKPOINT =====================
const PELANGI = ["#ff3b30", "#ff9500", "#ffd60a", "#34c759", "#00c7ff", "#0a5cff", "#bf5af2"];

function buatObby100() {
  const parts = [], Y = 30;
  const tambah = (n, x, y, z, sx, sy, sz, w, cc = true, b = "kotak") =>
    parts.push({ ...partBaru(b), n, x, y, z, sx, sy, sz, w, cc });
  tambah("spawn", 0, Y + .75, 0, 4, .5, 4, "#ffffff", true, "spawn");
  for (let i = 0; i < 100; i++) {
    const baris = Math.floor(i / 10), kol = i % 10, arah = baris % 2 ? -1 : 1;
    const x0 = (arah > 0 ? kol : 10 - kol) * 36, z = baris * 36, warna = PELANGI[i % 7];
    const pijak = (u, y, dz, sx, sz, w = warna, n = "S" + (i + 1)) => tambah(n, x0 + arah * u, y, z + dz, sx, 1, sz, w);
    tambah("CP" + i, x0, Y, z, 6, 1, 8, "#ffffff");
    if (i % 5 === 0) {
      for (const s of [-5, 5]) tambah("Tiang", x0, Y + 4, z + s, 1, 9, 1, warna, false);
      tambah("Gerbang", x0, Y + 9, z, 1, 1, 11, PELANGI[(i + 3) % 7], false);
    }
    const jenis = i % 6;
    if (jenis === 0) [6.5, 11, 15.5, 20, 24.5, 29].forEach((u, k) => pijak(u, Y, k % 2 ? 2.5 : -2.5, 3, 3, PELANGI[k]));
    if (jenis === 1) for (let k = 0; k < 10; k++) pijak(4.5 + k * 3, Y + Math.min(k, 9 - k) * .7, 0, 3, 5, PELANGI[k % 7]);
    if (jenis === 2) {
      pijak(18, Y, 0, 30, 6);
      [9, 15, 21, 27].forEach(u => tambah("Lava", x0 + arah * u, Y + 1, z, 1, 1, 6, "#ff1500", false));
    }
    if (jenis === 3) { pijak(7.5, Y, 0, 9, 1.5); pijak(16.5, Y, 1.2, 9, 1.5, PELANGI[(i + 2) % 7]); pijak(27, Y, 0, 12, 1.5); }
    if (jenis === 4) [0, 1, 2, 1, 0, 1, 0].forEach((h, k) => pijak(6 + k * 4, Y + h, 0, 2.5, 2.5, PELANGI[k]));
    if (jenis === 5) for (let k = 0; k < 8; k++) pijak(5.5 + k * 3.6, Y, Math.sin(k / 7 * Math.PI) * 7, 2.8, 2.8, PELANGI[k % 7]);
    if (kol === 9 && i < 99) tambah("Belok", x0 + arah * 36, Y, z + 18, 6, 1, 36, "#cfd8dc");
  }
  tambah("CP100", 0, Y, 324, 12, 1, 12, "#ffd700");
  return parts;
}

// ===== TOMBOL DI EDITOR =====
let dataObby = [], cpObby = null, tahanObby = null;
const muatObby = parts => { dataObby = parts.filter(d => /^(CP\d+|Lava.*)$/i.test(d.n)); cpObby = tahanObby = null; };

const studioObby = bukaStudio;
bukaStudio = async id => {
  await studioObby(id);
  const atas = document.querySelector("#bengkel .atas");
  if (!atas) return;
  const play = [...atas.children].find(b => b.textContent === "▶ Play"), main = play.onclick;
  play.onclick = async () => { muatObby(((await akun("proyek/" + id).get()).val() || {}).parts || []); main(); };
  let yakin = false;
  atas.append(el("button", "🌈 Obby 100", "", e => {
    if (!yakin) { yakin = true; e.target.textContent = "Ganti isi map? Tekan lagi"; return; }
    ubahMap(id, async () => {
      await akun("proyek/" + id).set({ nama: "Obby Pelangi 100 Stage", parts: buatObby100(), w: Date.now() });
      await akun("setelan/" + id).update({ void: true, langit: "#8fd3ff" });
      await db.ref("skripPeta/" + id).set({ d: uid, s: [] });
    });
  }));
};
const mainObby = mainkan;
mainkan = (id, p) => { muatObby(p.parts || []); return mainObby(id, p); };

// ===== CHECKPOINT, LAVA, JATUH =====
const gerakObby = gerak;
gerak = (k, t, d) => {
  gerakObby(k, t, d);
  const atas = document.querySelector("#bengkel .atas");
  if (d.x !== undefined || !$("bengkel") || (atas && !atas.classList.contains("sembunyi"))) return;
  const p = k.g.position;
  if (tahanObby) { // dudukkan pemain di checkpoint sampai mendarat
    const { c, top, set } = tahanObby;
    if (Math.abs(p.y - top) < .01) tahanObby = null;
    else {
      const turun = Math.max(.1, set - p.y);
      p.set(c.x, top + turun * .9, c.z); tahanObby.set = p.y;
    }
    return;
  }
  let kena = false;
  for (const a of dataObby) {
    if (Math.abs(p.x - a.x) > a.sx / 2 + .6 || Math.abs(p.z - a.z) > a.sz / 2 + .6) continue;
    const top = a.y + a.sy / 2;
    if (/^Lava/i.test(a.n)) { if (p.y < top - .1 && p.y > a.y - a.sy / 2 - 4) kena = true; }
    else if (Math.abs(p.y - top) < .5 && cpObby !== a) {
      cpObby = a; pesan("✅ Checkpoint " + a.n.slice(2));
    }
  }
  if (cpObby && !(typeof izin !== "undefined" && izin.fly) && (kena || p.y < cpObby.y - 10)) {
    const top = cpObby.y + cpObby.sy / 2;
    p.set(cpObby.x, top + 1, cpObby.z);
    tahanObby = { c: cpObby, top, set: p.y };
  }
};
// ===== ANTI LAG: PART JAUH TIDAK DIGAMBAR =====
const JARAK_LIHAT = 140; // kecilkan kalau masih lag
let cekLag = 0, aktifLag = 0;

const aturJauh = pos => sceneSk && sceneSk.traverse(o => {
  if (!o.isMesh || !(o.parent === sceneSk || o.parent.children.length > 20)) return;
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z);
  o.layers.set(!pos || o.position.distanceTo(pos) - r < JARAK_LIHAT ? 0 : 1);
});

const gerakLag = gerak;
gerak = (k, t, d) => {
  gerakLag(k, t, d);
  if (d.x !== undefined || !$("bengkel")) return;
  aktifLag = Date.now();
  if (t - cekLag > 400) { cekLag = t; aturJauh(k.g.position); }
};
setInterval(() => { if (aktifLag && Date.now() - aktifLag > 600) { aktifLag = 0; aturJauh(null); } }, 500);
// ===================== 4000 PART, 25 MATERIAL, SUARA =====================
const obbyDasar = buatObby100;
buatObby100 = () => {
  const semua = [];
  for (let b = 0; b < 5; b++) {
    for (const d of obbyDasar()) {
      if (b && d.b === "spawn") continue;
      const n = /^CP\d+$/.test(d.n) ? "CP" + (+d.n.slice(2) + b * 100) : d.n;
      semua.push({ ...d, n, z: d.z + b * 360 });
    }
    if (b < 4) semua.push({ ...partBaru("kotak"), n: "Belok", x: 0, y: 30, z: b * 360 + 342, sx: 6, sy: 1, sz: 36, w: "#cfd8dc", cc: true });
  }
  const hasil = semua.filter(d => d.z <= 1720); // berhenti di stage 480
  hasil.push({ ...partBaru("kotak"), n: "CP480", x: 0, y: 30, z: 1728, sx: 12, sy: 1, sz: 12, w: "#ffd700", cc: true });
  return hasil;
};

// ===== 25 MATERIAL: [pola, warna, bening, menyala] =====
const MATERIAL = {
  Plastik: ["", "#a3a2a5"], Halus: ["", "#e0e0e0"], Neon: ["", "#00e5ff", 0, .8], Kaca: ["kilap", "#bfe9ff", .6], Es: ["kilap", "#a8e6ff", .25],
  Batu: ["bintik", "#7d7f7d"], BatuBata: ["bata", "#b5523b"], Beton: ["bintik", "#9e9e9e"], Pasir: ["bintik", "#e5c98a"], Rumput: ["rumput", "#4caf50"],
  Kayu: ["serat", "#a0672f"], Papan: ["papan", "#c28b4e"], Logam: ["garis", "#8d99a6"], Emas: ["kilap", "#ffc400", 0, .25], Berlian: ["ubin", "#6ff3ff", .15, .3],
  Marmer: ["urat", "#eeeeee"], Granit: ["bintik", "#8a6f6a"], Kerikil: ["kerikil", "#8f8a80"], Salju: ["bintik", "#f7fbff", 0, .15], Kain: ["kain", "#8e44ad"],
  Lava: ["urat", "#ff5a00", 0, .7], Karat: ["kerikil", "#9a5433"], Foil: ["ubin", "#cfd8dc", 0, .2], Tanah: ["kerikil", "#6d4c2f"], Air: ["urat", "#1e88e5", .45]
};
const teksturCache = {};
function tekstur(pola) {
  if (!pola) return null;
  if (teksturCache[pola]) return teksturCache[pola];
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), acak = n => Math.random() * n;
  const kotak = (a, b, w, h, abu) => { x.fillStyle = `rgb(${abu},${abu},${abu})`; x.fillRect(a, b, w, h); };
  kotak(0, 0, 64, 64, 240);
  if (pola === "bintik") for (let i = 0; i < 500; i++) kotak(acak(64), acak(64), 2, 2, 150 + acak(105));
  if (pola === "kerikil") for (let i = 0; i < 70; i++) kotak(acak(64), acak(64), 4 + acak(6), 4 + acak(6), 120 + acak(135));
  if (pola === "rumput") for (let i = 0; i < 300; i++) kotak(acak(64), acak(64), 2, 5, 140 + acak(115));
  if (pola === "bata") for (let r = 0; r < 4; r++) { kotak(0, r * 16, 64, 2, 130); for (let k = 0; k < 3; k++) kotak(k * 32 - (r % 2) * 16, r * 16, 2, 16, 130); }
  if (pola === "serat") for (let i = 0; i < 40; i++) kotak(0, acak(64), 64, 1 + acak(2), 160 + acak(70));
  if (pola === "papan") for (let k = 0; k < 4; k++) { kotak(0, k * 16, 64, 2, 110); for (let i = 0; i < 4; i++) kotak(acak(40), k * 16 + 3 + acak(10), 24, 1, 185); }
  if (pola === "garis") for (let i = 0; i < 64; i += 4) kotak(0, i, 64, 2, 195);
  if (pola === "kain") for (let i = 0; i < 64; i += 4) { kotak(i, 0, 2, 64, 200); kotak(0, i, 64, 1, 170); }
  if (pola === "ubin") for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) kotak(i * 16 + 1, j * 16 + 1, 14, 14, (i + j) % 2 ? 255 : 190);
  if (pola === "kilap") { x.strokeStyle = "#fff"; x.lineWidth = 6; x.beginPath(); x.moveTo(8, 56); x.lineTo(56, 8); x.stroke(); kotak(8, 8, 10, 4, 200); }
  if (pola === "urat") { x.strokeStyle = "#999"; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, acak(64)); x.bezierCurveTo(20, acak(64), 40, acak(64), 64, acak(64)); x.stroke(); } }
  return teksturCache[pola] = new THREE.CanvasTexture(c);
}
function pasangMaterial(o) {
  const isi = MATERIAL[o.userData.mat];
  if (!isi) return;
  const [pola, , bening = 0, nyala = 0] = isi, m = o.material;
  if (o.userData.matAktif !== o.userData.mat) {
    o.userData.matAktif = o.userData.mat;
    m.map = tekstur(pola); m.transparent = bening > 0; m.opacity = 1 - bening; m.needsUpdate = true;
  }
  if (nyala && m.emissive.getHexString() !== "333333") m.emissive.copy(m.color).multiplyScalar(nyala);
}
setInterval(() => { if ($("bengkel") && sceneSk) sceneSk.traverse(o => { if (o.isMesh && o.userData.mat) pasangMaterial(o); }); }, 500);

const mainMat = mainkan;
mainkan = async (id, p) => {
  await mainMat(id, p);
  if (!$("bengkel") || document.querySelector("#bengkel .atas")) return;
  const parts = p.parts || [], awal = p.setelan && p.setelan.void ? 0 : 1;
  sceneSk.children.filter(c => c.isMesh).slice(awal, awal + parts.length).forEach((o, i) => { if (parts[i].mat) o.userData.mat = parts[i].mat; });
};

const studioMat = bukaStudio;
bukaStudio = async id => {
  await studioMat(id);
  const atas = document.querySelector("#bengkel .atas");
  if (atas) atas.append(el("button", "🧱 Material", "", () => {
    const pilih = [];
    sceneSk.traverse(o => { if (o.isMesh && o.userData.n && o.material.emissive.getHexString() === "333333") pilih.push(o); });
    if (!pilih.length) return pesan("Pilih part dulu");
    const w = kotakPanel();
    w.style.gridTemplateColumns = "1fr 1fr 1fr";
    w.append(...Object.keys(MATERIAL).map(n => el("button", n, "", () => {
      for (const o of pilih) { o.userData.mat = n; o.userData.matAktif = ""; o.userData.w = MATERIAL[n][1]; o.material.color.set(o.userData.w); pasangMaterial(o); }
      w.remove(); pesan("Material: " + n + ". Tekan 💾 untuk simpan");
    })), el("button", "Tutup", "utama", () => w.remove()));
  }));
};

// ===== SUARA: [nada awal, nada akhir, lama, jenis] =====
const SUARA = {
  checkpoint: [[523, 523, .12], [659, 659, .12], [784, 1047, .3]], koin: [[988, 988, .07, "square"], [1319, 1319, .2, "square"]],
  menang: [[523, 523, .15], [659, 659, .15], [784, 784, .15], [1047, 1047, .5]], kalah: [[392, 330, .25], [294, 147, .5]],
  ledakan: [[180, 30, .6, "sawtooth"]], laser: [[1800, 200, .2, "sawtooth"]], pintu: [[150, 90, .5, "square"]], lompat: [[220, 950, .25, "triangle"]],
  klik: [[700, 500, .06, "square"]], splash: [[900, 80, .35, "triangle"]], alarm: [[800, 600, .2, "square"], [800, 600, .2, "square"]],
  powerup: [[300, 600, .15], [500, 1000, .15], [700, 1400, .2]], sakit: [[300, 90, .18, "sawtooth"]], teleport: [[200, 1600, .4]]
};
function mainkanSuara(n) {
  let jeda = 0;
  for (const [a, b, lama, jenis = "sine"] of SUARA[n] || []) {
    setTimeout(() => { if (typeof bunyi === "function") bunyi(a, b, lama, jenis, .15); }, jeda);
    jeda += lama * 800;
  }
}
const pesanSuara = pesan;
pesan = t => { if (String(t).startsWith("✅ Checkpoint")) mainkanSuara("checkpoint"); pesanSuara(t); };

const mulaiSuara = mulaiSkrip;
mulaiSkrip = (kode, parts, mesh, log) => mulaiSuara(kode.length ? [{ n: "suara", k: `game.suara = n => kirim({ t: "suara", n });` }, ...kode] : kode, parts, mesh, log);
addEventListener("message", e => {
  if (sk && e.source === sk.bingkai.contentWindow && e.data && e.data.t === "suara") mainkanSuara(String(e.data.n));
});

// ===== AI: MATERIAL DAN SUARA =====
const tanyaMat = tanyaGemini;
tanyaGemini = (key, isi) => {
  isi[isi.length - 1].parts[0].text += `
Setiap part boleh punya "material", pilih yang cocok: ${Object.keys(MATERIAL).join(", ")}.
game.suara(nama) memainkan suara: ${Object.keys(SUARA).join(", ")}. Selalu pasang suara yang cocok pada kejadian penting (checkpoint, koin, lava, menang, pintu).`;
  return tanyaMat(key, isi);
};
const hasilMat = pakaiHasil;
pakaiHasil = async (id, hasil) => {
  await hasilMat(id, hasil);
  const daftar = new Map((hasil.parts || []).filter(a => MATERIAL[a.material]).map(a => [String(a.nama).slice(0, 30), a.material]));
  if (!daftar.size) return;
  await ubahMap(id, async () => {
    const proyek = (await akun("proyek/" + id).get()).val();
    proyek.parts.forEach(d => { if (daftar.has(d.n)) d.mat = daftar.get(d.n); });
    await akun("proyek/" + id).set(proyek);
  });
};
