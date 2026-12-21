// CONFIG
firebase.initializeApp({
  apiKey: "AIzaSyAXtKAVYkj7wzz1tBZ23frVDRkDpI0t88o",
  authDomain: "sharkblox-e9b8a.firebaseapp.com",
  databaseURL: "https://sharkblox-e9b8a-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "sharkblox-e9b8a",
  appId: "1:131819339929:web:fefcef559d230175b9b808"
});
const auth = firebase.auth(), db = firebase.database();
const $ = id => document.getElementById(id);
const AKHIR = "@sharkblox.example";
let uid, nama, saya = {}, teman = {}, minta = {}, daftar = false, draf = {};

const pesan = t => { $("pesan").textContent = t; setTimeout(() => $("pesan").textContent = "", 3000); };
const salah = e => pesan(
  e.code === "auth/email-already-in-use" ? "Nama sudah dipakai" :
  /credential|password|user-not-found/.test(e.code) ? "Nama atau password salah" : e.message);
const tampil = (id, ya) => $(id).classList.toggle("sembunyi", !ya);
function el(tag, teks, kelas, klik) {
  const x = document.createElement(tag);
  x.textContent = teks || ""; x.className = kelas || ""; x.onclick = klik || null;
  return x;
}

// LOGIN DAN DAFTAR
$("ganti").onclick = () => {
  daftar = !daftar;
  tampil("khususDaftar", daftar);
  $("masuk").textContent = daftar ? "Daftar" : "Masuk";
  $("ganti").textContent = daftar ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar";
};
$("masuk").onclick = () => {
  const n = $("nama").value.trim().toLowerCase(), s = $("sandi").value;
  if (!/^[a-z0-9_]{3,20}$/.test(n)) return pesan("Nama 3-20: huruf, angka, _");
  if (s.length < 6) return pesan("Password minimal 6");
  draf = daftar ? { tampil: $("tampil").value.trim(), email: $("email").value.trim() } : {};
  auth[daftar ? "createUserWithEmailAndPassword" : "signInWithEmailAndPassword"](n + AKHIR, s).catch(salah);
};

// MULAI SETELAH LOGIN
auth.onAuthStateChanged(async user => {
  $("pesan").textContent = "";
  tampil("auth", !user); tampil("app", user);
  if (!user) return;
  uid = user.uid; nama = user.email.split("@")[0];
  try {
    const profil = db.ref("profil/" + uid);
    if (!(await profil.child("username").get()).exists()) {
      const lama = (await db.ref("users/" + uid + "/display").get()).val();
      await db.ref().update({
        ["profil/" + uid]: { username: nama, display: draf.tampil || lama || nama, bio: "" },
        ["cari/" + nama]: uid
      });
      if (draf.email) await db.ref("users/" + uid).update({ username: nama, email: draf.email });
    }
    db.ref(".info/connected").on("value", s => {
      if (!s.val()) return;
      profil.child("online").onDisconnect().set(false);
      profil.child("online").set(true);
    });
    profil.on("value", s => {
      saya = s.val() || {};
      $("saya").textContent = saya.display;
      $("profilku").textContent = saya.display + " (@" + nama + ")";
    });
    db.ref("teman/" + uid).on("value", s => pantauTeman(s.val() || {}));
    db.ref("minta/" + uid).on("value", s => { minta = s.val() || {}; gambarTeman(); });
  } catch (e) { salah(e); }
});

// DAFTAR TEMAN
function pantauTeman(ids) {
  for (const id in teman) if (!ids[id]) { db.ref("profil/" + id).off(); delete teman[id]; }
  for (const id in ids) if (!teman[id]) {
    teman[id] = {};
    db.ref("profil/" + id).on("value", s => { teman[id] = s.val() || {}; gambarTeman(); });
  }
  gambarTeman();
}
function kartu(p, klik) {
  const k = el("div", "", "orang", klik);
  k.append(el("div", (p.display || "?")[0].toUpperCase(), "bulat" + (p.online ? " online" : "")), p.display || "...");
  return k;
}
function gambarTeman() {
  const n = Object.keys(minta).length;
  const tambah = el("div", "", "orang", bukaTeman);
  tambah.append(el("div", "+", "bulat"), "Tambah ");
  if (n) tambah.append(el("span", n, "angka"));
  $("jumlah").textContent = "Teman (" + Object.keys(teman).length + ")";
  $("teman").replaceChildren(tambah, ...Object.entries(teman).map(([id, p]) => kartu(p, () => bukaProfil(id))));
}

// LEMBAR (halaman di atas)
function buka(...isi) { tampil("laci", false); $("isi").replaceChildren(...isi); tampil("lembar", true); }
$("tutup").onclick = () => tampil("lembar", false);

async function bukaTeman() {
  const input = el("input"); input.placeholder = "Nama pengguna teman"; input.autocapitalize = "none";
  const kirim = el("button", "Kirim permintaan", "utama lebar", async () => {
    const n = input.value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(n) || n === nama) return pesan("Nama tidak valid");
    const id = (await db.ref("cari/" + n).get()).val();
    if (!id) return pesan("Pengguna tidak ditemukan");
    if (teman[id]) return pesan("Sudah berteman");
    db.ref("minta/" + id + "/" + uid).set(true).then(() => pesan("Terkirim")).catch(salah);
  });
  const list = [];
  for (const id in minta) {
    const p = (await db.ref("profil/" + id).get()).val() || {};
    const k = el("div", p.display + " (@" + p.username + ")", "kosong");
    const jawab = terima => {
      const u = { ["minta/" + uid + "/" + id]: null };
      if (terima) u["teman/" + uid + "/" + id] = u["teman/" + id + "/" + uid] = true;
      db.ref().update(u).then(() => k.remove()).catch(salah);
    };
    k.append(el("button", "Terima", "utama lebar", () => jawab(true)), el("button", "Tolak", "lebar", () => jawab(false)));
    list.push(k);
  }
  buka(el("h2", "Tambah teman"), input, kirim, el("h3", "Permintaan masuk"),
    ...(list.length ? list : [el("p", "Belum ada")]));
}

// PROFIL TEMAN
function bukaProfil(id) {
  const p = teman[id];
  const join = el("button", p.online && p.main ? "Gabung bermain " + p.main : "Tidak sedang bermain", "utama lebar",
    () => pesan("Game belum tersedia"));
  join.disabled = !(p.online && p.main);
  buka(kartu(p), el("p", "@" + p.username), el("p", p.online ? "Online" : "Offline"),
    el("p", p.bio || "Belum ada bio", "kosong"), join,
    el("button", "Hapus teman", "lebar", () => {
      db.ref().update({ ["teman/" + uid + "/" + id]: null, ["teman/" + id + "/" + uid]: null })
        .then(() => tampil("lembar", false)).catch(salah);
    }));
}

// PROFIL SENDIRI
$("profilku").onclick = () => {
  const d = el("input"), b = el("input");
  d.value = saya.display; d.maxLength = 20; b.value = saya.bio || ""; b.maxLength = 150; b.placeholder = "Bio";
  buka(el("h2", "@" + nama), d, b, el("button", "Simpan", "utama lebar", () => {
    if (!d.value.trim()) return pesan("Isi nama tampilan");
    db.ref("profil/" + uid).update({ display: d.value.trim(), bio: b.value.trim() })
      .then(() => pesan("Tersimpan")).catch(salah);
  }));
};

// MENU
$("menu").onclick = () => tampil("laci", true);
$("laci").onclick = e => { if (e.target === $("laci")) tampil("laci", false); };
$("cari").onclick = $("menuTeman").onclick = bukaTeman;
$("keluar").onclick = async () => {
  const o = db.ref("profil/" + uid + "/online");
  await o.onDisconnect().cancel(); await o.set(false); await auth.signOut(); location.reload();
};
document.querySelectorAll("nav button").forEach(t => t.onclick = () => {
  document.querySelectorAll("nav button").forEach(x => x.classList.toggle("aktif", x === t));
  document.querySelectorAll("section").forEach(s => tampil(s.id, s.id === t.dataset.hal));
  $("judul").textContent = t.dataset.hal === "beranda" ? "SharKblox" : t.innerText.trim().split("\n").pop();
});
