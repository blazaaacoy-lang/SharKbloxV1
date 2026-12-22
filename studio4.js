// DATA SKRIP
let petaAktif = null, sim = null, idSim = null, terakhirSim = 0;
const mainAsli = mainkan;
mainkan = (id, p) => { if (!$("bengkel")) { petaAktif = p; idSim = id; } return mainAsli(id, p); };

async function mulaiSim(akar) {
  const hud = el("div"); hud.id = "hud";
  hud.style.cssText = "position:absolute;left:50%;top:10px;transform:translateX(-50%);background:#000a;border-radius:10px;padding:6px 12px;white-space:nowrap";
  akar.append(hud);
  const s = sim = { uang: 0, tas: 0, level: 0, jeda: new Map(), lompat: null, hud, id: idSim };
  if (s.id) Object.assign(s, (await akun("sim/" + s.id).get()).val());
  s.siap = true; tulisSim(s);
}
function tulisSim(s) {
  s.hud.textContent = `💰 ${s.uang}  🎒 ${s.tas}  ⚡x${s.level + 1}`;
  if (s.id && s.siap) akun("sim/" + s.id).set({ uang: s.uang, tas: s.tas, level: s.level }).catch(salah);
}

// JALANKAN SKRIP SAAT DISENTUH
const gerakSim = gerak;
gerak = (k, t, d) => {
  gerakSim(k, t, d);
  const akar = $("bengkel");
  if (d.x !== undefined || !akar) return;
  terakhirSim = performance.now();
  if (!sim || !sim.hud.isConnected) { mulaiSim(akar); return; }
  if (!sim.siap) return;
  const p = k.g.position, s = sim;
  if (s.lompat) {
    const u = (t - s.lompat.t) / 500;
    if (u >= 1) s.lompat = null;
    else if (u >= 0) p.y = s.lompat.y + s.lompat.tinggi * Math.sin(u * Math.PI / 2);
  }
  const grup = k.g.parent.children.find(o => o.isGroup && o.children[0] && o.children[0].userData.n);
  const parts = grup ? grup.children.map(m => m.userData) : (petaAktif && petaAktif.parts) || [];
  const keAtas = x => p.set(x.x, x.y + x.sy / 2, x.z);
  for (const x of parts) {
    if (Math.abs(p.x - x.x) > x.sx / 2 + .8 || Math.abs(p.z - x.z) > x.sz / 2 + .8 ||
      p.y < x.y - x.sy / 2 - 1 || p.y > x.y + x.sy / 2 + .5) continue;
    const [perintah, ...sisa] = String(x.n).split(":"), isi = sisa.join(":").trim(), n = Math.max(0, +isi || 0);
    if (t < (s.jeda.get(x) || 0)) continue;
    let jeda = 1000;
    switch (perintah.trim().toLowerCase()) {
      case "koin": s.tas += (n || 1) * (s.level + 1); tulisSim(s); break;
      case "jual": if (s.tas) { s.uang += s.tas * (n || 1); s.tas = 0; tulisSim(s); pesan("Terjual!"); } break;
      case "upgrade": {
        const harga = (n || 50) * 2 ** s.level;
        if (s.uang >= harga) { s.uang -= harga; s.level++; tulisSim(s); pesan("Upgrade!"); }
        else pesan("Butuh " + harga);
        jeda = 2500; break;
      }
      case "lava": { const sp = parts.find(q => q.b === "spawn"); sp ? keAtas(sp) : p.set(0, 0, 0); break; }
      case "trampolin": s.lompat = { t, y: p.y, tinggi: Math.min(80, n || 20) }; break;
      case "teleport": { const tujuan = parts.find(q => q !== x && q.n === isi); if (tujuan) keAtas(tujuan); jeda = 3000; break; }
      case "pesan": pesan(isi.slice(0, 80)); jeda = 4000; break;
      case "finish": pesan("🏁 Finish!"); jeda = 10000; break;
      default: continue;
    }
    s.jeda.set(x, t + jeda);
  }
};
setInterval(() => {
  // CHECKPOINT DAN DATA TERSIMPAN
tulisSim = s => {
  s.hud.textContent = `💰 ${s.uang}  🎒 ${s.tas}  ⚡x${s.level + 1}  🚩${s.cp ? s.cp.no : 0}`;
  if (s.id && s.siap) akun("sim/" + s.id).set({ uang: s.uang, tas: s.tas, level: s.level, cp: s.cp || null }).catch(salah);
};
const mulaiAsli = mulaiSim;
mulaiSim = akar => {
  if ($("out")) idSim = null; // tes di editor tidak disimpan
  return mulaiAsli(akar);
};
const gerakCp = gerak;
gerak = (k, t, d) => {
  gerakCp(k, t, d);
  const s = sim;
  if (d.x !== undefined || !$("bengkel") || !s || !s.siap) return;
  const p = k.g.position;
  const grup = k.g.parent.children.find(o => o.isGroup && o.children[0] && o.children[0].userData.n);
  const parts = grup ? grup.children.map(m => m.userData) : (petaAktif && petaAktif.parts) || [];

  // simpan checkpoint saat disentuh
  for (const x of parts) {
    const [perintah, nomor] = String(x.n).toLowerCase().split(":");
    if (perintah.trim() !== "checkpoint") continue;
    if (Math.abs(p.x - x.x) > x.sx / 2 + .8 || Math.abs(p.z - x.z) > x.sz / 2 + .8 ||
      p.y < x.y - x.sy / 2 - 1 || p.y > x.y + x.sy / 2 + .5) continue;
    const no = +nomor || 1;
    if (!s.cp || no > s.cp.no) {
      s.cp = { x: x.x, y: x.y + x.sy / 2, z: x.z, no };
      tulisSim(s); pesan("🚩 Checkpoint " + no);
    }
  }

  // balik ke checkpoint saat masuk lagi, kena lava, atau jatuh
  const sp = parts.find(q => q.b === "spawn");
  const diSpawn = sp ? p.x === sp.x && p.z === sp.z && Math.abs(p.y - sp.y - sp.sy / 2) < .01 : p.x === 0 && p.z === 0 && p.y === 0;
  if (s.cp && (!s.pindah || diSpawn)) p.set(s.cp.x, s.cp.y, s.cp.z);
  s.pindah = true;
};
  if (sim && performance.now() - terakhirSim > 500) { sim.hud.remove(); sim = null; }
}, 500);
