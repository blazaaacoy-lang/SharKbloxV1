// ===== DATA =====
let swDaftar = [], swPunya = false, swPegang = false, swHp = 100, swTebas = 0, swDiri = null, swReset = () => {};

document.head.insertAdjacentHTML("beforeend", `<style>
#hotbar{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;display:flex;gap:8px;align-items:center}
#hotbar button{width:58px;height:58px;font-size:26px;background:#000a;border:3px solid transparent;border-radius:12px}
#hotbar button.aktif{border-color:#ffd54a}
#ambil{position:absolute;left:50%;transform:translateX(-50%);bottom:84px;background:#000c;padding:12px 18px}
#tebas{position:absolute;right:24px;bottom:110px;width:66px;height:66px;font-size:30px;background:#000a;border-radius:50%}
</style>`);

// ===== BENTUK PEDANG =====
function buatPedang() {
  const g = new THREE.Group();
  const kotak = (w, h, p, warna, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), new THREE.MeshLambertMaterial({ color: warna }));
    m.position.z = z; g.add(m);
  };
  kotak(.25, .25, .8, "#6b4226", .1); kotak(1, .3, .2, "#ffd54a", .55); kotak(.18, .45, 2.8, "#dfe8ef", 2);
  g.position.y = -1.8;
  return g;
}

// ===== TOMBOL =====
function aturUI(layar, pos) {
  if (swDaftar.length && layar.id === "bengkel" && !swPunya) {
    const dekat = swDaftar.some(d => Math.hypot(pos.x - d.x, pos.z - d.z) < d.sx / 2 + 4 && Math.abs(pos.y - d.y) < 8);
    if (dekat && !$("ambil")) {
      const b = el("button", "🗡️ Ambil Sword", "", () => { swPunya = true; b.remove(); });
      b.id = "ambil"; layar.append(b);
    } else if (!dekat && $("ambil")) $("ambil").remove();
  }
  const ada = swPunya || !!izin.sword;
  if (!ada) swPegang = false;
  if (!$("hotbar")) {
    const h = el("div"); h.id = "hotbar";
    h.append(el("span", ""), el("button", "", "", () => { if (swPunya || izin.sword) swPegang = !swPegang; }));
    layar.append(h);
  }
  const [nyawa, slot] = $("hotbar").children;
  nyawa.textContent = "❤️ " + swHp;
  slot.textContent = ada ? "🗡️" : "";
  slot.className = swPegang ? "aktif" : "";
  if (swPegang && !$("tebas")) {
    const b = el("button", "⚔️", "", () => {
      if (Date.now() - swTebas < 500) return;
      swTebas = Date.now();
      if (typeof bunyi === "function") bunyi(900, 150, .18, "sawtooth", .1);
    });
    b.id = "tebas"; layar.append(b);
  } else if (!swPegang && $("tebas")) $("tebas").remove();
}

// ===== KENA TEBAS =====
function kenaTebas(d) {
  if (!swDiri) return;
  const p = swDiri.position, dx = p.x - d.x, dz = p.z - d.z;
  const depan = Math.sin(d.r) * dx + Math.cos(d.r) * dz > 0;
  if (Math.hypot(dx, dz) > 6 || Math.abs(p.y - d.y) > 4 || !depan) return;
  swHp -= 20;
  if (swHp <= 0) { swHp = 100; swReset(); pesan("Kamu tumbang"); }
  const bar = document.querySelector("#bengkel #darah i");
  if (bar) bar.style.width = swHp + "%";
}

// ===== ANIMASI DAN SINKRON =====
const gerakPedang = gerak;
gerak = (k, t, d) => {
  gerakPedang(k, t, d);
  const layar = $("arena") || $("bengkel");
  if (!layar) return;
  if (d.x === undefined) { // karakter sendiri
    swDiri = k.g;
    aturUI(layar, k.g.position);
    d.p = swPegang ? 1 : 0; d.s = swTebas; // ikut terkirim ke server
  }
  if (d.p && !k.pedang) { k.pedang = buatPedang(); k.tangan[0].add(k.pedang); }
  if (k.pedang) k.pedang.visible = !!d.p;
  if (k.tebas === undefined) k.tebas = d.s || 0;
  else if (d.s && d.s !== k.tebas) {
    k.tebas = d.s; k.mulai = t;
    if (d.x !== undefined) kenaTebas(d);
  }
  const f = (t - k.mulai) / 300;
  if (d.p && f >= 0 && f < 1) { k.tangan[0].rotation.x = -2.8 + f * 2.6; k.tangan[0].rotation.z = 0; }
};

// ===== MASUK GAME =====
const mainPedang = mainkan;
mainkan = (id, p) => {
  swDaftar = (p.parts || []).filter(d => /^(sword|pedang)/i.test(d.n || ""));
  return mainPedang(id, p);
};
const menuPedang = pasangMenuGame;
pasangMenuGame = opsi => {
  swPunya = false; swPegang = false; swHp = 100; swDiri = null;
  swReset = opsi.reset;
  menuPedang({ ...opsi, reset: () => { swHp = 100; opsi.reset(); } });
};

// ===== PERINTAH OWNER =====
const panelPedang = panelOwner;
panelOwner = panel => {
  panelPedang(panel);
  const nm = panel.querySelector("input");
  panel.lastElementChild.before(el("button", "🗡️ Beri Sword ON/OFF", "lebar", async () => {
    try {
      const n = nm.value.trim().toLowerCase().replace("@", "");
      const id = !n ? uid : /^[a-z0-9_]{3,20}$/.test(n) && (await db.ref("cari/" + n).get()).val();
      if (!id) throw Error("Pemain tidak ditemukan");
      const ref = db.ref("efek/izin/" + id + "/sword");
      await ref.set(!(await ref.get()).val());
      pesan("Berhasil");
    } catch (e) { salah(e); }
  }));
};
