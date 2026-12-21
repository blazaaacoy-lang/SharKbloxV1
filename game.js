// PENGATURAN
const NAMA_GAME = "Pulau Hiu", MAKS = 10;
const ruang = db.ref("dunia/pulau");

document.head.insertAdjacentHTML("beforeend", `<style>
.sampul{height:170px;border-radius:14px;background:linear-gradient(#6fd0ff 55%,#e8d08a 55% 75%,#1383b5 75%);display:grid;place-items:center;font-size:56px}
#layar{position:fixed;top:0;left:0;z-index:20;transform-origin:top left;touch-action:none;user-select:none;overflow:hidden;background:#6fd0ff}
#layar canvas{display:block}
#stik{position:absolute;left:30px;bottom:24px;width:120px;height:120px;border-radius:50%;background:#0004;touch-action:none}
#stik i{position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:#fffc;pointer-events:none}
#lompat{position:absolute;right:36px;bottom:36px;width:84px;height:84px;border-radius:50%;background:#0006}
#exit{position:absolute;left:12px;top:12px;background:#0006}
</style>`);

// KARTU GAME DAN HALAMAN DETAIL
function kartuGame() {
  const k = el("div", "", "", bukaGame);
  k.append(el("div", "🏝️", "sampul"), el("h3", NAMA_GAME));
  return k;
}
for (const id of ["beranda", "teratas"]) $(id).querySelector(".kosong").replaceWith(kartuGame());

async function bukaGame() {
  const n = (await ruang.get()).numChildren();
  buka(el("div", "🏝️", "sampul"), el("h2", NAMA_GAME),
    el("p", "Jalan-jalan dan lompat di pulau bareng teman."),
    el("p", `Server 1: ${n} dari maksimal ${MAKS} pemain`, "kosong"),
    el("button", "▶ Main", "utama lebar", mulaiMain));
}

// TOMBOL GABUNG DI PROFIL TEMAN
const profilLama = bukaProfil;
bukaProfil = id => {
  profilLama(id);
  const t = $("isi").querySelector(".utama");
  if (t && !t.disabled) t.onclick = mulaiMain;
};

// LABEL NAMA
function label(teks) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const x = c.getContext("2d");
  x.font = "bold 32px sans-serif"; x.textAlign = "center";
  x.fillStyle = "#fff"; x.strokeStyle = "#000"; x.lineWidth = 5;
  x.strokeText(teks, 128, 44); x.fillText(teks, 128, 44);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.set(6, 1.5, 1); s.position.y = 6;
  return s;
}

// MULAI MAIN
async function mulaiMain() {
  if ($("layar")) return;
  const isi = (await ruang.get()).val() || {};
  if (!isi[uid] && Object.keys(isi).length >= MAKS) return pesan("Server penuh");
  tampil("lembar", false);

  const layar = el("div"); layar.id = "layar";
  const stik = el("div"); stik.id = "stik"; stik.append(el("i"));
  const tLompat = el("button", "⬆"); tLompat.id = "lompat";
  const tKeluar = el("button", "✕"); tKeluar.id = "exit";
  const mesinGame = new THREE.WebGLRenderer({ antialias: true });
  layar.append(mesinGame.domElement, stik, tLompat, tKeluar);
  document.body.append(layar);

  // DUNIA
  const dunia = adeganBaru();
  dunia.background = new THREE.Color("#6fd0ff");
  const kam = new THREE.PerspectiveCamera(60, 1, .1, 500);
  const benda = (geo, warna, x, y, z) => {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: warna }));
    m.position.set(x, y, z); dunia.add(m); return m;
  };
  benda(new THREE.BoxGeometry(400, 1, 400), "#1383b5", 0, -1.5, 0);
  benda(new THREE.CylinderGeometry(40, 42, 2, 32), "#e8d08a", 0, -1, 0);
  const balok = [[10, -6, 2], [15, -11, 4], [10, -17, 6], [-14, 8, 3]];
  for (const [x, z, t] of balok) benda(new THREE.BoxGeometry(5, t, 5), "#8d6e63", x, t / 2, z);
  for (const [x, z] of [[-20, -18], [24, 14], [-8, 26], [30, -12]]) {
    benda(new THREE.CylinderGeometry(.6, .9, 9, 8), "#795548", x, 4.5, z);
    benda(new THREE.ConeGeometry(4.5, 3, 8), "#2e9e4f", x, 10, z);
  }

  // SAYA
  const aku = buatKarakter(saya.avatar); dunia.add(aku);
  aku.position.set(Math.random() * 8 - 4, 0, Math.random() * 8 - 4);
  let jx = 0, jy = 0, vy = 0, yaw = 0, xGeser = null, kirim = 0, terakhir = "", lalu = performance.now(), frame;

  // UKURAN (selalu miring)
  let miring = false;
  const ukur = () => {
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
    const p = Math.max(1, Math.hypot(dx, dy) / 40);
    dx /= p; dy /= p; jx = dx / 40; jy = dy / 40;
    stik.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  };
  stik.onpointerup = stik.onpointercancel = () => {
    pusat = null; jx = jy = 0; stik.firstChild.style.transform = "";
  };
  const kv = mesinGame.domElement;
  kv.onpointerdown = e => xGeser = lokal(e)[0];
  kv.onpointermove = e => {
    if (xGeser === null) return;
    const x = lokal(e)[0]; yaw -= (x - xGeser) * .008; xGeser = x;
  };
  kv.onpointerup = kv.onpointercancel = () => xGeser = null;

  // TABRAKAN
  const diBalok = (x, z, [bx, bz]) => Math.abs(x - bx) < 3 && Math.abs(z - bz) < 3;
  const lantai = (x, z, y) => Math.max(0, ...balok.filter(b => diBalok(x, z, b) && y >= b[2] - .6).map(b => b[2]));
  const boleh = (x, z, y) => Math.hypot(x, z) < 39 && !balok.some(b => diBalok(x, z, b) && y < b[2] - .6);
  tLompat.onpointerdown = () => {
    const p = aku.position;
    if (p.y <= lantai(p.x, p.z, p.y) + .05) vy = 15;
  };

  // PEMAIN LAIN
  const lain = {};
  const hapus = id => { dunia.remove(lain[id].g); buang(lain[id].g); delete lain[id]; };
  const dengar = ruang.on("value", s => {
    const data = s.val() || {};
    for (const id in lain) if (!data[id]) hapus(id);
    for (const id in data) {
      if (id === uid || typeof data[id].x !== "number") continue;
      if (!lain[id]) {
        const g = buatKarakter(data[id].a);
        g.add(label(String(data[id].n || "?")));
        g.position.set(data[id].x, data[id].y, data[id].z);
        dunia.add(g); lain[id] = { g };
      }
      lain[id].d = data[id];
    }
  }, salah);

  const nodeku = ruang.child(uid), status = db.ref("profil/" + uid + "/main");
  nodeku.onDisconnect().remove(); status.onDisconnect().remove();
  status.set(NAMA_GAME);

  // LOOP
  (function jalan(t = performance.now()) {
    frame = requestAnimationFrame(jalan);
    const dt = Math.min((t - lalu) / 1000, .05); lalu = t;
    const p = aku.position, c = Math.cos(yaw), s = Math.sin(yaw);
    const vx = (c * jx + s * jy) * 12, vz = (-s * jx + c * jy) * 12;
    if (boleh(p.x + vx * dt, p.z, p.y)) p.x += vx * dt;
    if (boleh(p.x, p.z + vz * dt, p.y)) p.z += vz * dt;
    if (vx || vz) aku.rotation.y = Math.atan2(vx, vz);
    vy -= 40 * dt; p.y += vy * dt;
    const dasar = lantai(p.x, p.z, p.y);
    if (p.y < dasar) { p.y = dasar; vy = 0; }
    for (const id in lain) {
      const { g, d } = lain[id];
      g.position.lerp(new THREE.Vector3(d.x, d.y, d.z), .2);
      g.rotation.y = d.r;
    }
    kam.position.set(p.x + s * 16, p.y + 10, p.z + c * 16);
    kam.lookAt(p.x, p.y + 3, p.z);
    mesinGame.render(dunia, kam);
    if (t - kirim > 100) {
      const data = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), r: +aku.rotation.y.toFixed(2),
        n: saya.display || nama, a: saya.avatar || null };
      const teks = JSON.stringify(data);
      if (teks !== terakhir || t - kirim > 2000) { nodeku.set(data).catch(salah); terakhir = teks; kirim = t; }
    }
  })();

  // KELUAR
  tKeluar.onclick = () => {
    cancelAnimationFrame(frame);
    removeEventListener("resize", ukur);
    ruang.off("value", dengar);
    nodeku.onDisconnect().cancel(); status.onDisconnect().cancel();
    nodeku.remove(); status.remove();
    mesinGame.dispose(); mesinGame.forceContextLoss(); layar.remove();
  };
}
