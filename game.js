// PENGATURAN
const NAMA_GAME = "Pulau Hiu", MAKS = 10;
const ruang = db.ref("dunia/pulau"), logChat = db.ref("dunia/pulauLog");

document.head.insertAdjacentHTML("beforeend", `<style>
.sampul{height:170px;border-radius:14px;background:linear-gradient(#6fd0ff 55%,#e8d08a 55% 75%,#1383b5 75%);display:grid;place-items:center;font-size:56px}
#arena{position:fixed;top:0;left:0;z-index:20;transform-origin:top left;touch-action:none;user-select:none;overflow:hidden}
#arena canvas{display:block}
#arena>button,#stik{position:absolute;background:#0007}
#bLogo,#bChat{top:10px;width:48px;height:48px;padding:4px}
#bLogo{left:10px}#bChat{left:66px}
#bLogo img{width:100%;height:100%;object-fit:contain}
#stik{left:30px;bottom:24px;width:120px;height:120px;border-radius:50%;touch-action:none}
#stik i{position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:#fffc;pointer-events:none}
#lompat,#emo{right:32px;bottom:28px;width:80px;height:80px;border-radius:50%}
#emo{bottom:120px}
#darah{position:absolute;right:14px;top:18px;width:150px;height:16px;background:#0007;border-radius:8px;overflow:hidden}
#darah i{display:block;height:100%;background:#35d07f}
#panel{position:absolute;left:10px;top:66px;width:46%;max-height:70%;overflow:auto;background:#0d1d29ee;border-radius:14px;padding:10px;touch-action:auto}
.pemain{display:flex;align-items:center;gap:8px;margin:6px 0}
.pemain .bulat{width:42px;height:42px;margin:0;flex:none}
.pemain span{flex:1}
</style>`);

// KARTU GAME DAN DETAIL
function kartuGame() {
  const k = el("div", "", "", bukaGame);
  k.append(el("div", "🏝️", "sampul"), el("h3", NAMA_GAME));
  return k;
}
for (const id of ["beranda", "teratas"]) $(id).querySelector(".kosong").replaceWith(kartuGame());
async function bukaGame() {
  const n = (await ruang.get()).numChildren();
  buka(el("div", "🏝️", "sampul"), el("h2", NAMA_GAME),
    el("p", `Server 1: ${n} dari maksimal ${MAKS} pemain`, "kosong"),
    el("button", "▶ Main", "utama lebar", mulaiMain));
}
const profilLama = bukaProfil;
bukaProfil = id => {
  profilLama(id);
  const t = $("isi").querySelector(".utama");
  if (t && !t.disabled) t.onclick = mulaiMain;
};

// TULISAN NAMA DAN BUBBLE
function tulisan(teks, bubble) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 80;
  const x = c.getContext("2d");
  x.font = "bold 34px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  if (bubble) {
    const w = Math.min(x.measureText(teks).width + 40, 512);
    x.fillStyle = "#fff"; x.fillRect(256 - w / 2, 8, w, 64);
  } else { x.lineWidth = 6; x.strokeStyle = "#000"; x.strokeText(teks, 256, 40); }
  x.fillStyle = bubble ? "#111" : "#fff";
  x.fillText(teks, 256, 40, 480);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(10, 1.56, 1); s.position.y = bubble ? 7.4 : 5.8;
  return s;
}

// RANGKA KARAKTER (sendi kaki dan tangan)
function rig(data) {
  const b = buatKarakter(data), c = [...b.children], g = new THREE.Group();
  const sendi = (x, y, ...isi) => {
    const p = new THREE.Group(); p.position.set(x, y, 0);
    for (const m of isi) { m.position.x -= x; m.position.y -= y; p.add(m); }
    b.add(p); return p;
  };
  const kaki = [sendi(-.47, 1.8, c[0]), sendi(.47, 1.8, c[3])];
  const tangan = [sendi(-1.37, 3.6, c[1], c[2]), sendi(1.37, 3.6, c[4], c[5])];
  g.add(b);
  return { g, b, kaki, tangan, udara: 0, darat: 0, bubble: null };
}

// ANIMASI
function gerak(k, t, d) {
  const { b, kaki: [a, c], tangan: [l, r] } = k, s = t / 1000;
  for (const p of [a, c, l, r]) p.rotation.set(0, 0, 0);
  b.position.y = 0; b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1);
  if (d.m) { b.rotation.x = -1.57; b.position.y = .6; return; }
  if (k.udara && !d.u) k.darat = t;
  k.udara = d.u;
  if (d.u) {
    l.rotation.z = -2.6; r.rotation.z = 2.6; a.rotation.x = .4; c.rotation.x = -.4;
    b.scale.set(.9, 1.15, .9);
  } else if (d.j) {
    const w = Math.sin(s * 11) * .8;
    a.rotation.x = r.rotation.x = w; c.rotation.x = l.rotation.x = -w;
    b.position.y = Math.abs(w) * .25;
  } else if (d.e === 1) {
    b.position.y = Math.abs(Math.sin(s * 8)) * .6; b.rotation.y = Math.sin(s * 4) * .7;
    l.rotation.z = -2 - Math.sin(s * 8) * .7; r.rotation.z = 2 - Math.sin(s * 8) * .7;
  } else if (d.e === 2) l.rotation.x = -1.57;
  else if (d.e === 3) l.rotation.z = -2.6 + Math.sin(s * 9) * .45;
  const p = (t - k.darat) / 400; // pantulan trampolin
  if (p >= 0 && p < 1) {
    const q = Math.sin(p * Math.PI * 3) * (1 - p) * .35;
    b.scale.set(1 + q * .6, 1 - q, 1 + q * .6);
  }
}
function bubble(k, teks) {
  if (k.bubble) k.g.remove(k.bubble);
  const s = k.bubble = tulisan(teks, true);
  k.g.add(s);
  setTimeout(() => { k.g.remove(s); s.material.map.dispose(); s.material.dispose(); }, 5000);
}

// MULAI MAIN
async function mulaiMain() {
  if ($("arena")) return;
  const ada = (await ruang.get()).val() || {};
  if (!ada[uid] && Object.keys(ada).length >= MAKS) return pesan("Server penuh");
  tampil("lembar", false);

  const layar = el("div"); layar.id = "arena";
  const beri = (x, id) => { x.id = id; layar.append(x); return x; };
  const mesinGame = new THREE.WebGLRenderer({ antialias: true }), kv = mesinGame.domElement;
  layar.append(kv);
  const stik = beri(el("div"), "stik"); stik.append(el("i"));
  const bLogo = beri(el("button"), "bLogo");
  const img = el("img"); img.src = "logo.png"; img.alt = "🦈"; bLogo.append(img);
  const bChat = beri(el("button", "💬"), "bChat");
  const tLompat = beri(el("button", "⬆"), "lompat"), tEmo = beri(el("button", "😄"), "emo");
  const isiDarah = el("i"); beri(el("div"), "darah").append(isiDarah);
  const panel = beri(el("div", "", "sembunyi"), "panel");
  document.body.append(layar);

  // DUNIA
  const dunia = adeganBaru(); dunia.background = new THREE.Color("#6fd0ff");
  const kam = new THREE.PerspectiveCamera(60, 1, .1, 500);
  const benda = (geo, warna, x, y, z) => {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: warna }));
    m.position.set(x, y, z); dunia.add(m);
  };
  benda(new THREE.BoxGeometry(400, 1, 400), "#1383b5", 0, -1.5, 0);
  benda(new THREE.CylinderGeometry(40, 42, 2, 32), "#e8d08a", 0, -1, 0);
  benda(new THREE.BoxGeometry(8, .1, 8), "#9e9e9e", 0, .05, 0); // SpawnLocation
  const balok = [[10, -8, 2], [15, -13, 4], [10, -19, 6], [-14, 8, 3]];
  for (const [x, z, t] of balok) benda(new THREE.BoxGeometry(5, t, 5), "#8d6e63", x, t / 2, z);
  for (const [x, z] of [[-20, -18], [24, 14], [-8, 26], [30, -12]]) {
    benda(new THREE.CylinderGeometry(.6, .9, 9, 8), "#795548", x, 4.5, z);
    benda(new THREE.ConeGeometry(4.5, 3, 8), "#2e9e4f", x, 10, z);
  }

  // PEMAIN SAYA
  const aku = rig(saya.avatar), p = aku.g.position, spawn = [Math.random() * 6 - 3, Math.random() * 6 - 3];
  dunia.add(aku.g); p.set(spawn[0], 0, spawn[1]);
  let hp = 100, emote = 0, jx = 0, jy = 0, vy = 0, yaw = 0, xGeser = null, kirim = 0, lalu = performance.now(), frame, buka_ = "";
  const darah = v => { hp = v; isiDarah.style.width = v + "%"; };
  darah(100);

  // LAYAR MIRING
  let miring = false;
  const ukur = () => {
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    miring = innerHeight > innerWidth;
    const w = miring ? innerHeight : innerWidth, h = miring ? innerWidth : innerHeight;
    layar.style.width = w + "px"; layar.style.height = h + "px";
    layar.style.transform = miring ? `translate(${innerWidth}px,0) rotate(90deg)` : "none";
    mesinGame.setSize(w, h); kam.aspect = w / h; kam.updateProjectionMatrix();
  };
  addEventListener("resize", ukur); ukur();
  const lokal = e => miring ? [e.clientY, -e.clientX] : [e.clientX, e.clientY];

  // KONTROL
  let pusat = null;
  stik.onpointerdown = e => { stik.setPointerCapture(e.pointerId); pusat = lokal(e); };
  stik.onpointermove = e => {
    if (!pusat) return;
    const [x, y] = lokal(e);
    let dx = x - pusat[0], dy = y - pusat[1];
    const n = Math.max(1, Math.hypot(dx, dy) / 40);
    dx /= n; dy /= n; jx = dx / 40; jy = dy / 40;
    stik.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  };
  stik.onpointerup = stik.onpointercancel = () => { pusat = null; jx = jy = 0; stik.firstChild.style.transform = ""; };
  kv.onpointerdown = e => xGeser = lokal(e)[0];
  kv.onpointermove = e => {
    if (xGeser === null) return;
    const x = lokal(e)[0]; yaw -= (x - xGeser) * .008; xGeser = x;
  };
  kv.onpointerup = kv.onpointercancel = () => xGeser = null;
  const diBalok = (x, z, [bx, bz]) => Math.abs(x - bx) < 3 && Math.abs(z - bz) < 3;
  const lantai = () => Math.max(0, ...balok.filter(b => diBalok(p.x, p.z, b) && p.y >= b[2] - .6).map(b => b[2]));
  const boleh = (x, z) => Math.hypot(x, z) < 39 && !balok.some(b => diBalok(x, z, b) && p.y < b[2] - .6);
  tLompat.onpointerdown = () => { if (hp && p.y <= lantai() + .05) { vy = 17; emote = 0; } };

  // PANEL
  const tutup = () => { panel.classList.add("sembunyi"); buka_ = ""; if (document.activeElement) document.activeElement.blur(); };
  const bukaPanel = (nama_, ...isi) => {
    if (buka_ === nama_) return tutup();
    buka_ = nama_; panel.replaceChildren(...isi); panel.classList.remove("sembunyi");
  };
  tEmo.onclick = () => bukaPanel("emote", ...["💃 Dance", "👉 Nunjuk", "👋 Lambai"].map((n, i) =>
    el("button", n, "lebar", () => { emote = i + 1; tutup(); })));

  // MENU LOGO
  const baris = (nama_, data, id) => {
    const r = el("div", "", "pemain"), f = el("div", "", "bulat");
    pasangFoto(f, data); r.append(f, el("span", nama_));
    if (id) r.append(teman[id] ? el("small", "Teman") : el("button", "+ Add", "utama", () =>
      db.ref("minta/" + id + "/" + uid).set(true).then(() => pesan("Permintaan terkirim")).catch(salah)));
    return r;
  };
  const lain = {};
  bLogo.onclick = () => bukaPanel("menu",
    el("h3", `Pemain ${Object.keys(lain).length + 1}/${MAKS}`),
    baris(saya.display + " (kamu)", saya.avatar),
    ...Object.entries(lain).map(([id, k]) => baris(k.d.n, k.d.a, id)),
    el("button", "🔄 Reset karakter", "lebar", () => {
      tutup();
      if (!hp) return;
      darah(0); emote = 0;
      setTimeout(() => { p.set(spawn[0], 0, spawn[1]); vy = 0; darah(100); }, 3000);
    }),
    el("button", "▶ Lanjut", "utama lebar", tutup),
    el("button", "🚪 Keluar", "lebar", () => keluar()));

  // CHAT SERVER
  let semua = [], lihat = null;
  const riwayatKotak = el("div"), input = el("input");
  input.placeholder = "Ketik pesan"; input.maxLength = 60;
  const gambarChat = () => {
    riwayatKotak.replaceChildren(...semua.map(m => el("p", m.n + ": " + m.t)));
    panel.scrollTop = panel.scrollHeight;
  };
  const kirimChat = () => {
    const t = input.value.trim();
    if (!t) return;
    input.value = ""; tutup();
    logChat.child(uid).push({ n: saya.display || nama, t, w: firebase.database.ServerValue.TIMESTAMP }).catch(salah);
  };
  input.onkeydown = e => { if (e.key === "Enter") kirimChat(); };
  bChat.onclick = () => { bukaPanel("chat", riwayatKotak, input, el("button", "Kirim", "utama lebar", kirimChat)); gambarChat(); };
  const dengarChat = logChat.on("value", s => {
    const list = [];
    for (const [id, isi] of Object.entries(s.val() || {}))
      for (const [kunci, m] of Object.entries(isi)) list.push({ ...m, id, kunci });
    semua = list.sort((x, y) => x.w - y.w).slice(-30);
    if (lihat) for (const m of semua) if (!lihat.has(m.kunci)) {
      const k = m.id === uid ? aku : lain[m.id];
      if (k) bubble(k, m.t);
    }
    lihat = new Set(semua.map(m => m.kunci));
    if (buka_ === "chat") gambarChat();
  }, salah);

  // PEMAIN LAIN
  const hapus = id => { dunia.remove(lain[id].g); buang(lain[id].b); delete lain[id]; };
  const dengar = ruang.on("value", s => {
    const data = s.val() || {};
    for (const id in lain) if (!data[id]) hapus(id);
    for (const id in data) {
      const d = data[id];
      if (id === uid || typeof d.x !== "number") continue;
      if (!lain[id]) {
        const k = lain[id] = rig(d.a);
        k.g.add(tulisan(String(d.n || "?")));
        k.g.position.set(d.x, d.y, d.z); dunia.add(k.g);
      }
      lain[id].d = d;
    }
  }, salah);
  const nodeku = ruang.child(uid), status = db.ref("profil/" + uid + "/main");
  nodeku.onDisconnect().remove(); status.onDisconnect().remove(); logChat.child(uid).onDisconnect().remove();
  status.set(NAMA_GAME);
  
  // GRAFIK
  const grafik = JSON.parse(localStorage.getItem("grafik") || "{}");
  if (grafik.tajam) { mesinGame.setPixelRatio(Math.min(devicePixelRatio, 2)); ukur(); }
  if (grafik.bayang) {
    mesinGame.shadowMap.enabled = true;
    const m = new THREE.DirectionalLight(0xffffff, .35);
    m.position.set(20, 40, 20); m.castShadow = true;
    Object.assign(m.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 });
    m.shadow.mapSize.set(1024, 1024); dunia.add(m);
    dunia.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  }
  // LOOP
  (function jalan(t = performance.now()) {
    frame = requestAnimationFrame(jalan);
    const dt = Math.min((t - lalu) / 1000, .05); lalu = t;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const vx = hp ? (c * jx + s * jy) * 12 : 0, vz = hp ? (-s * jx + c * jy) * 12 : 0;
    if (boleh(p.x + vx * dt, p.z)) p.x += vx * dt;
    if (boleh(p.x, p.z + vz * dt)) p.z += vz * dt;
    if (vx || vz) { aku.g.rotation.y = Math.atan2(vx, vz); emote = 0; }
    vy -= 40 * dt; p.y += vy * dt;
    const dasar = lantai();
    if (p.y <= dasar) { p.y = dasar; vy = 0; }
    const d = { j: vx || vz ? 1 : 0, u: p.y > dasar + .05 ? 1 : 0, e: emote, m: hp ? 0 : 1 };
    gerak(aku, t, d);
    for (const id in lain) {
      const k = lain[id];
      k.g.position.lerp(new THREE.Vector3(k.d.x, k.d.y, k.d.z), .2);
      k.g.rotation.y = k.d.r;
      gerak(k, t, k.d);
    }
    kam.position.set(p.x + s * 16, p.y + 10, p.z + c * 16);
    kam.lookAt(p.x, p.y + 3, p.z);
    mesinGame.render(dunia, kam);
    if (t - kirim > 100) {
      kirim = t;
      nodeku.set({ ...d, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2),
        r: +aku.g.rotation.y.toFixed(2), n: saya.display || nama, a: saya.avatar || null }).catch(salah);
    }
  })();

  // KELUAR
  function keluar() {
    cancelAnimationFrame(frame);
    removeEventListener("resize", ukur);
    ruang.off("value", dengar); logChat.off("value", dengarChat);
    nodeku.onDisconnect().cancel(); status.onDisconnect().cancel(); logChat.child(uid).onDisconnect().cancel();
    nodeku.remove(); status.remove(); logChat.child(uid).remove();
    mesinGame.dispose(); mesinGame.forceContextLoss(); layar.remove();
  }
}
