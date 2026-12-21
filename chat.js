// GAYA CHAT
document.head.insertAdjacentHTML("beforeend", `<style>
.baris-chat{display:flex;align-items:center;gap:12px;width:100%;margin:6px 0;text-align:left}
.baris-chat .bulat{width:48px;height:48px;margin:0}
.gelembung{background:#1b3345;border-radius:14px;padding:10px 14px;margin:6px auto 6px 0;max-width:80%;width:fit-content;overflow-wrap:anywhere}
.gelembung.aku{background:#00b8a9;color:#06211f;margin:6px 0 6px auto}
#logGame{position:absolute;left:12px;top:64px;max-width:45%;pointer-events:none;font-size:14px}
#logGame div{background:#0007;border-radius:8px;padding:4px 8px;margin:3px 0;width:fit-content}
#tChat{position:absolute;right:12px;top:12px;background:#0006}
#cepat{position:absolute;right:12px;top:64px;display:grid;gap:6px}
#cepat button{background:#000a;padding:8px 14px}
</style>`);

// HALAMAN CHAT
function daftarChat() {
  const isi = Object.entries(teman).map(([id, p]) => {
    const b = el("button", "", "baris-chat", () => bukaChat(id));
    const f = el("span", "", "bulat");
    pasangFoto(f, p.avatar);
    b.append(f, el("span", p.display || "..."));
    return b;
  });
  $("chat").replaceChildren(...(isi.length ? isi : [el("div", "Tambah teman dulu buat mulai chat", "kosong")]));
}
const gambarLama = gambarTeman;
gambarTeman = () => { gambarLama(); daftarChat(); };

// RUANG CHAT TEMAN
let stopChat = () => {};
function bukaChat(id) {
  stopChat();
  const ref = db.ref("chat/" + [uid, id].sort().join("/")).limitToLast(40);
  const kotak = el("div"), input = el("input");
  input.placeholder = "Tulis pesan"; input.maxLength = 200;
  const kirim = () => {
    const t = input.value.trim();
    if (!t) return;
    input.value = "";
    ref.ref.push({ d: uid, t }).catch(salah);
  };
  input.onkeydown = e => { if (e.key === "Enter") kirim(); };
  buka(el("h2", teman[id].display), kotak, input, el("button", "Kirim", "utama lebar", kirim));
  const dengar = ref.on("value", s => {
    const list = Object.values(s.val() || {});
    kotak.replaceChildren(...list.map(m => el("div", m.t, "gelembung" + (m.d === uid ? " aku" : ""))));
    $("lembar").scrollTop = $("lembar").scrollHeight;
  }, salah);
  stopChat = () => ref.off("value", dengar);
}
$("tutup").addEventListener("click", () => stopChat());

// TOMBOL CHAT DI PROFIL TEMAN
const profilSebelum = bukaProfil;
bukaProfil = id => {
  profilSebelum(id);
  $("isi").append(el("button", "💬 Chat", "lebar", () => bukaChat(id)));
};
