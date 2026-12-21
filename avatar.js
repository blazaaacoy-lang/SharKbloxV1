// GAYA HALAMAN AVATAR
document.head.insertAdjacentHTML("beforeend", `<style>
#kanvas{width:100%;height:320px;border-radius:16px;background:linear-gradient(#46525f,#1b222b);touch-action:pan-y}
.kisi{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:8px 0}
.kisi button{height:64px;border:3px solid transparent;font-size:13px}
.kisi .pilih{border-color:#00b8a9}
.bulat{background-size:cover}
.mini{display:inline-block;width:26px;height:26px;margin:0;vertical-align:middle}
#saya{display:inline-block;vertical-align:middle;margin-left:10px}
#beranda>.bulat{display:inline-block;vertical-align:middle;width:56px;height:56px;margin:0}
#profilku{background-repeat:no-repeat;background-position:8px center;background-size:40px;padding-left:56px;min-height:56px}
</style>`);
document.head.append(Object.assign(document.createElement("style"), { textContent: "" }));

// DATA AVATAR
const AWAL = { kulit: "#f2c79b", baju: "#1e90ff", celana: "#2d3a4a", wajah: "senyum" };
const PILIHAN = {
  kulit: ["#f2c79b", "#d9a066", "#a86b3c", "#6b4226", "#f5d142", "#e8e8e8", "#6fbf73", "#8ab4f8"],
  baju: ["#1e90ff", "#e53935", "#00b8a9", "#8e44ad", "#ff7aac", "#ffb300", "#222222", "#eeeeee"],
  celana: ["#2d3a4a", "#111111", "#1b5e20", "#5d4037", "#283593", "#b71c1c", "#9e9e9e", "#f5f5f5"],
  wajah: ["senyum", "senang", "datar", "kedip"]
};
let pakai = { ...AWAL }, riwayat = [], ulang = [], tabAktif = "kulit", model, sudut = 0;
const fotoCache = {};

// MODEL KARAKTER
function teksturWajah(d) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = d.kulit; x.fillRect(0, 0, 128, 128);
  x.fillStyle = x.strokeStyle = "#1a1a1a"; x.lineWidth = 7; x.lineCap = "round";
  x.fillRect(32, 40, 12, 22);
  if (d.wajah === "kedip") x.fillRect(78, 50, 20, 7); else x.fillRect(84, 40, 12, 22);
  x.beginPath();
  if (d.wajah === "datar") { x.moveTo(44, 90); x.lineTo(84, 90); x.stroke(); }
  else if (d.wajah === "senang") { x.arc(64, 80, 24, 0, Math.PI); x.fill(); }
  else { x.arc(64, 74, 26, .5, 2.64); x.stroke(); }
  return new THREE.CanvasTexture(c);
}
function buatKarakter(data) {
  const d = { ...AWAL, ...data }, g = new THREE.Group();
  const cat = w => new THREE.MeshLambertMaterial({ color: w });
  const kotak = (w, h, t, mat, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), mat);
    m.position.set(x, y, 0); g.add(m);
  };
  for (const s of [-1, 1]) {
    kotak(.9, 1.8, .9, cat(d.celana), s * .47, .9);
    kotak(.8, 1.2, .9, cat(d.baju), s * 1.37, 3);
    kotak(.8, .6, .9, cat(d.kulit), s * 1.37, 2.1);
  }
  kotak(1.9, 1.8, 1, cat(d.baju), 0, 2.7);
  const kulit = cat(d.kulit), muka = new THREE.MeshLambertMaterial({ map: teksturWajah(d) });
  kotak(1.3, 1.25, 1.2, [kulit, kulit, kulit, kulit, muka, kulit], 0, 4.25);
  return g;
}
function buang(g) {
  g.traverse(m => {
    if (!m.isMesh) return;
    m.geometry.dispose();
    [].concat(m.material).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); });
  });
}
function adeganBaru() {
  const s = new THREE.Scene(), l = new THREE.DirectionalLight(0xffffff, .5);
  l.position.set(3, 5, 6);
  s.add(new THREE.HemisphereLight(0xffffff, 0x445566, .85), l);
  return s;
}

// FOTO PROFIL DARI AVATAR
const mesinFoto = new THREE.WebGLRenderer({ alpha: true, antialias: true });
mesinFoto.setSize(144, 144);
const adeganFoto = adeganBaru(), kameraFoto = new THREE.PerspectiveCamera(30, 1, .1, 100);
kameraFoto.position.set(0, 3.6, 7); kameraFoto.lookAt(0, 3.4, 0);
function foto(data) {
  const d = { ...AWAL, ...data }, kunci = JSON.stringify(d);
  if (!fotoCache[kunci]) {
    const k = buatKarakter(d);
    adeganFoto.add(k); mesinFoto.render(adeganFoto, kameraFoto);
    fotoCache[kunci] = mesinFoto.domElement.toDataURL();
    adeganFoto.remove(k); buang(k);
  }
  return fotoCache[kunci];
}
function pasangFoto(bulat, data) {
  bulat.textContent = "";
  bulat.style.backgroundImage = `url(${foto(data)})`;
}
const kartuLama = kartu;
kartu = (p, klik) => {
  const k = kartuLama(p, klik);
  pasangFoto(k.querySelector(".bulat"), p.avatar);
  return k;
};
const fotoSaya = el("div", "", "bulat");
$("saya").before(fotoSaya);
const tombolNav = document.querySelector('nav [data-hal="avatar"]');
tombolNav.innerHTML = '<span class="bulat mini"></span><br>Avatar';

// HALAMAN AVATAR
const kanvas = el("canvas"); kanvas.id = "kanvas";
const barisTab = el("div", "", "baris"), kisi = el("div", "", "kisi");
function ubah(nilai) {
  riwayat.push(pakai); ulang = [];
  pakai = { ...pakai, [tabAktif]: nilai };
  segarkan();
}
function mundurMaju(dari, ke) {
  if (!dari.length) return;
  ke.push(pakai); pakai = dari.pop(); segarkan();
}
$("avatar").replaceChildren(kanvas,
  el("button", "↶ Undo", "", () => mundurMaju(riwayat, ulang)),
  el("button", "↷ Redo", "", () => mundurMaju(ulang, riwayat)),
  barisTab, kisi,
  el("button", "Simpan avatar", "utama lebar", () =>
    db.ref("profil/" + uid + "/avatar").set(pakai).then(() => pesan("Avatar tersimpan")).catch(salah)));

const mesin = new THREE.WebGLRenderer({ canvas: kanvas, alpha: true, antialias: true });
mesin.setPixelRatio(Math.min(devicePixelRatio, 2));
const adegan = adeganBaru(), kamera = new THREE.PerspectiveCamera(30, 1, .1, 100);
kamera.position.set(0, 3, 12); kamera.lookAt(0, 2.5, 0);

function segarkan() {
  if (model) { adegan.remove(model); buang(model); }
  model = buatKarakter(pakai); adegan.add(model);
  barisTab.replaceChildren(...Object.keys(PILIHAN).map(k =>
    el("button", k[0].toUpperCase() + k.slice(1), k === tabAktif ? "utama" : "",
      () => { tabAktif = k; segarkan(); })));
  kisi.replaceChildren(...PILIHAN[tabAktif].map(v => {
    const b = el("button", tabAktif === "wajah" ? v : "", pakai[tabAktif] === v ? "pilih" : "", () => ubah(v));
    if (tabAktif !== "wajah") b.style.background = v;
    return b;
  }));
}

// PUTAR PAKAI JARI
let xLama = null, lebar = 0;
kanvas.onpointerdown = e => xLama = e.clientX;
kanvas.onpointermove = e => {
  if (xLama === null) return;
  sudut += (e.clientX - xLama) * .012; xLama = e.clientX;
};
kanvas.onpointerup = kanvas.onpointercancel = () => xLama = null;
(function putar() {
  requestAnimationFrame(putar);
  const w = kanvas.clientWidth;
  if (!w || !model) return;
  if (w !== lebar) {
    lebar = w; mesin.setSize(w, 320, false);
    kamera.aspect = w / 320; kamera.updateProjectionMatrix();
  }
  model.rotation.y = sudut;
  mesin.render(adegan, kamera);
})();

// AMBIL AVATAR TERSIMPAN
auth.onAuthStateChanged(u => {
  if (!u) return;
  db.ref("profil/" + u.uid + "/avatar").on("value", s => {
    pakai = { ...AWAL, ...s.val() }; riwayat = []; ulang = [];
    segarkan();
    pasangFoto(fotoSaya, pakai);
    pasangFoto(tombolNav.firstChild, pakai);
    $("profilku").style.backgroundImage = `url(${foto(pakai)})`;
  });
});
