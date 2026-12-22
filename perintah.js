// ===== DATA =====
let izin = {}, tinggi = 0, mulaiTerbang = true;
window.tembus = false;

document.head.insertAdjacentHTML("beforeend", `<style>
#arena>#tOwner,#bengkel>#tOwner{position:absolute;left:142px;top:10px;width:58px;height:48px;background:#000a}
#terbang{position:absolute;right:130px;bottom:28px;display:grid;gap:8px}
#terbang button{width:56px;height:56px;background:#000a}
</style>`);

// ===== TERBANG =====
const gerakSayap = gerak;
gerak = (k, t, d) => {
  gerakSayap(k, t, d);
  if (d.x !== undefined) return; // hanya karakter sendiri
  const layar = $("arena") || $("bengkel");
  if (!izin.fly || !layar) { mulaiTerbang = true; if ($("terbang")) $("terbang").remove(); return; }
  if (mulaiTerbang) { tinggi = k.g.position.y + 4; mulaiTerbang = false; }
  if (!$("terbang")) {
    const w = el("div"); w.id = "terbang";
    w.append(el("button", "🔼", "", () => tinggi += 3), el("button", "🔽", "", () => tinggi -= 3));
    layar.append(w);
  }
  k.g.position.y = tinggi;
};

// ===== PANEL OWNER =====
function panelOwner(panel) {
  const nm = el("input"); nm.placeholder = "Nama pemain (kosong = aku)";
  const target = async () => {
    const n = nm.value.trim().toLowerCase().replace("@", "");
    if (!n) return uid;
    if (!/^[a-z0-9_]{3,20}$/.test(n)) throw Error("Nama tidak valid");
    const id = (await db.ref("cari/" + n).get()).val();
    if (!id) throw Error("Pemain tidak ditemukan");
    return id;
  };
  const tombol = (teks, f) => el("button", teks, "lebar", () => f().then(() => pesan("Berhasil")).catch(salah));
  const saklar = (teks, kunci) => tombol(teks, async () => {
    const ref = db.ref("efek/izin/" + await target() + "/" + kunci);
    await ref.set(!(await ref.get()).val());
  });
  panel.replaceChildren(el("h3", "👑 Perintah Owner"), nm,
    saklar("🕊️ Fly ON/OFF", "fly"),
    saklar("👻 Noclip ON/OFF", "noclip"),
    tombol("🌫️ Fog ON/OFF (semua)", async () => {
      const ref = db.ref("efek/kabut");
      await ref.set(!(await ref.get()).val());
    }),
    tombol("🚪 Kick", async () => {
      const id = await target();
      if (id === uid) throw Error("Isi nama pemain lain");
      await db.ref("perintah/" + id).set({ a: "kick", w: Date.now() });
    }),
    el("button", "Tutup", "utama lebar", () => panel.classList.add("sembunyi")));
  panel.classList.remove("sembunyi");
}

// ===== TOMBOL MAHKOTA =====
const menuAsli = pasangMenuGame;
pasangMenuGame = opsi => {
  menuAsli(opsi);
  if (!akuOwner()) return;
  const b = el("button", "👑", "", () => panelOwner(opsi.panel));
  b.id = "tOwner";
  opsi.panel.parentElement.append(b);
};

// ===== IZIN DARI OWNER =====
auth.onAuthStateChanged(u => {
  if (u) db.ref("efek/izin/" + u.uid).on("value", s => {
    izin = s.val() || {};
    window.tembus = !!izin.noclip;
  });
});
