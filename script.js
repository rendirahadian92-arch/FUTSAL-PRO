// ==========================================
// FUTSALPRO PREMIUM - SCRIPT.JS
// Multi User + Atlet Per Akun + Upload CSV
// Update:
// - Template CSV wajib hanya nama
// - Kelas, jenjang, kategori, posisi, nomor boleh kosong
// - Atlet bisa diedit satu per satu di dashboard
// - Nama atlet bisa diedit tanpa membuat data akun lain tercampur
// ==========================================

// ==========================================
// 0. KONEKSI FIREBASE
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyBcWiRPmz3T8dNZVNlZC6vOB0jmVFT2Aew",
    authDomain: "futsal-taktik-rendirahadian.firebaseapp.com",
    projectId: "futsal-taktik-rendirahadian",
    storageBucket: "futsal-taktik-rendirahadian.firebasestorage.app",
    messagingSenderId: "227357676622",
    appId: "1:227357676622:web:83c11065c2f0521f269f1f"
};

if (typeof firebase !== "undefined") {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
}

const db = firebase.firestore();
const auth = firebase.auth();

let currentUser = null;
let dashboardSudahInit = false;

// ==========================================
// 1. DATA GLOBAL
// ==========================================
let databasePemain = [];

const formasiData = {
    "1-2-1": [
        { t: 8, l: 50, n: 1 },
        { t: 35, l: 50, n: 2 },
        { t: 55, l: 30, n: 3 },
        { t: 55, l: 70, n: 4 },
        { t: 75, l: 50, n: 5 }
    ],
    "2-2": [
        { t: 8, l: 50, n: 1 },
        { t: 30, l: 35, n: 2 },
        { t: 30, l: 65, n: 3 },
        { t: 60, l: 35, n: 4 },
        { t: 60, l: 65, n: 5 }
    ],
    "4-0": [
        { t: 8, l: 50, n: 1 },
        { t: 25, l: 25, n: 2 },
        { t: 25, l: 75, n: 3 },
        { t: 50, l: 25, n: 4 },
        { t: 50, l: 75, n: 5 }
    ],
    "1-1-2": [
        { t: 8, l: 50, n: 1 },
        { t: 30, l: 50, n: 2 },
        { t: 60, l: 30, n: 3 },
        { t: 60, l: 70, n: 4 },
        { t: 80, l: 50, n: 5 }
    ],
    "3-1": [
        { t: 8, l: 50, n: 1 },
        { t: 30, l: 50, n: 2 },
        { t: 30, l: 30, n: 3 },
        { t: 30, l: 70, n: 4 },
        { t: 60, l: 50, n: 5 }
    ],
    "5v4": [
        { t: 8, l: 50, n: 1 },
        { t: 30, l: 20, n: 2 },
        { t: 30, l: 80, n: 3 },
        { t: 60, l: 20, n: 4 },
        { t: 60, l: 80, n: 5 }
    ],
    "2-2-lawan": [
        { t: 92, l: 50, n: 1 },
        { t: 70, l: 35, n: 2 },
        { t: 70, l: 65, n: 3 },
        { t: 40, l: 35, n: 4 },
        { t: 40, l: 65, n: 5 }
    ],
    "1-2-1-lawan": [
        { t: 92, l: 50, n: 1 },
        { t: 65, l: 50, n: 2 },
        { t: 45, l: 30, n: 3 },
        { t: 45, l: 70, n: 4 },
        { t: 25, l: 50, n: 5 }
    ],
    "4-0-lawan": [
        { t: 92, l: 50, n: 1 },
        { t: 75, l: 25, n: 2 },
        { t: 75, l: 75, n: 3 },
        { t: 50, l: 25, n: 4 },
        { t: 50, l: 75, n: 5 }
    ],
    "1-1-2-lawan": [
        { t: 92, l: 50, n: 1 },
        { t: 70, l: 50, n: 2 },
        { t: 40, l: 30, n: 3 },
        { t: 40, l: 70, n: 4 },
        { t: 20, l: 50, n: 5 }
    ],
    "3-1-lawan": [
        { t: 92, l: 50, n: 1 },
        { t: 70, l: 50, n: 2 },
        { t: 70, l: 30, n: 3 },
        { t: 70, l: 70, n: 4 },
        { t: 40, l: 50, n: 5 }
    ],
    "5v4-lawan": [
        { t: 92, l: 50, n: 1 },
        { t: 70, l: 20, n: 2 },
        { t: 70, l: 80, n: 3 },
        { t: 40, l: 20, n: 4 },
        { t: 40, l: 80, n: 5 }
    ]
};

// ==========================================
// 2. STATE & HELPER
// ==========================================
let filterAktif = "senior";
let kunciTerakhir = "";
let sedangMemuat = false;

function el(id) {
    return document.getElementById(id);
}

function cleanText(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
}

function todayISO() {
    return new Date().toISOString().slice(0, 10);
}

function getCurrentUser() {
    const user = auth.currentUser || currentUser;

    if (!user) {
        throw new Error("User belum login.");
    }

    return user;
}

function getCurrentUid() {
    return getCurrentUser().uid;
}

function getUserDocRef() {
    return db.collection("users").doc(getCurrentUid());
}

function getPlayersCollectionRef() {
    return db.collection("users").doc(getCurrentUid()).collection("players");
}

function getPlayerRef(playerId) {
    return getPlayersCollectionRef().doc(playerId);
}

function getRaporRef(raporId) {
    return db.collection("users").doc(getCurrentUid()).collection("rapor_pemain").doc(raporId);
}

function getLocalPrefixRapor() {
    const uid = currentUser ? currentUser.uid : "guest";
    return "futsalpro_rapor_" + uid + "_";
}

function getLocalKeyPlayers() {
    const uid = currentUser ? currentUser.uid : "guest";
    return "futsalpro_players_" + uid;
}

function buatAmanId(text) {
    return encodeURIComponent(cleanText(text).toLowerCase())
        .replace(/%/g, "_")
        .replace(/\./g, "_")
        .replace(/\//g, "_")
        .replace(/__/g, "_")
        .slice(0, 150);
}

function buatPlayerId(nama, kelas, jenjang) {
    return buatAmanId(nama + "_" + kelas + "_" + jenjang);
}

function buatRaporIdDariAtlet(atlet, tanggal) {
    if (atlet && atlet.id) {
        return atlet.id + "__" + tanggal;
    }

    return buatAmanId(atlet && atlet.nama ? atlet.nama : "atlet") + "__" + tanggal;
}

function localKeyRaporById(raporId) {
    return getLocalPrefixRapor() + raporId;
}

function angka(id) {
    const input = el(id);
    return input ? Math.max(0, Math.min(100, parseInt(input.value) || 0)) : 0;
}

function getGrade(rata) {
    if (rata >= 90) return "A";
    if (rata >= 80) return "B";
    if (rata >= 70) return "C";
    if (rata > 0) return "D";
    return "-";
}

function getGradeColor(grade) {
    if (grade === "A") return "#3b82f6";
    if (grade === "B") return "#10b981";
    if (grade === "C") return "#facc15";
    if (grade === "D") return "#f97316";
    return "#64748b";
}

function setStatus(text, tipe = "info") {
    const box = el("saveStatus");
    if (!box) return;

    box.className = "save-status " + tipe;
    box.innerText = text;
}

function setPlayerStatus(text, tipe = "info") {
    const box = el("playerStatus");
    if (!box) return;

    box.className = "save-status " + tipe;
    box.innerText = text;
}

function setSavingState(isSaving) {
    document.querySelectorAll(".btn-save-data, .btn-save-top").forEach(btn => {
        btn.disabled = isSaving;

        if (isSaving) {
            btn.dataset.oldText = btn.innerHTML;
            btn.innerHTML = "⏳ MENYIMPAN...";
        } else if (btn.dataset.oldText) {
            btn.innerHTML = btn.dataset.oldText;
            delete btn.dataset.oldText;
        }
    });
}

function setLoginLoading(isLoading) {
    ["btnLogin", "btnDaftar", "btnResetPassword"].forEach(id => {
        const btn = el(id);
        if (btn) btn.disabled = isLoading;
    });
}

// ==========================================
// 3. AUTHENTICATION
// ==========================================
async function loginFirebase() {
    const email = cleanText(el("email")?.value).toLowerCase();
    const password = el("password")?.value || "";

    if (!email || !password) {
        alert("Email dan password wajib diisi.");
        return;
    }

    try {
        setLoginLoading(true);
        await auth.signInWithEmailAndPassword(email, password);
        window.location.href = "dashboard.html";
    } catch (error) {
        alert("Login gagal: " + pesanErrorAuth(error));
    } finally {
        setLoginLoading(false);
    }
}

async function daftarFirebase() {
    const email = cleanText(el("email")?.value).toLowerCase();
    const password = el("password")?.value || "";

    if (!email || !password) {
        alert("Email dan password wajib diisi.");
        return;
    }

    if (password.length < 6) {
        alert("Password minimal 6 karakter.");
        return;
    }

    try {
        setLoginLoading(true);

        const result = await auth.createUserWithEmailAndPassword(email, password);
        currentUser = result.user;

        await simpanProfilUser();

        alert("Akun berhasil dibuat. Kamu akan masuk ke dashboard.");
        window.location.href = "dashboard.html";
    } catch (error) {
        alert("Daftar gagal: " + pesanErrorAuth(error));
    } finally {
        setLoginLoading(false);
    }
}

async function resetPasswordFirebase() {
    const email = cleanText(el("email")?.value).toLowerCase();

    if (!email) {
        alert("Isi email terlebih dahulu untuk reset password.");
        return;
    }

    try {
        setLoginLoading(true);
        await auth.sendPasswordResetEmail(email);
        alert("Link reset password sudah dikirim ke email: " + email);
    } catch (error) {
        alert("Reset password gagal: " + pesanErrorAuth(error));
    } finally {
        setLoginLoading(false);
    }
}

function pesanErrorAuth(error) {
    const code = error && error.code ? error.code : "";

    if (code === "auth/user-not-found") return "Akun tidak ditemukan.";
    if (code === "auth/wrong-password") return "Password salah.";
    if (code === "auth/invalid-email") return "Format email tidak valid.";
    if (code === "auth/email-already-in-use") return "Email ini sudah terdaftar.";
    if (code === "auth/weak-password") return "Password terlalu lemah. Minimal 6 karakter.";
    if (code === "auth/network-request-failed") return "Koneksi internet bermasalah.";
    if (code === "auth/too-many-requests") return "Terlalu banyak percobaan. Coba lagi nanti.";

    return error.message || "Terjadi kesalahan.";
}

async function simpanProfilUser() {
    const user = getCurrentUser();
    const userRef = getUserDocRef();
    const userSnap = await userRef.get();
    const data = {
        displayName: user.displayName || user.email || "User",
        email: user.email || "",
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (!userSnap.exists) {
        data.role = "user";
        data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
    }

    await userRef.set(data, { merge: true });
}

function logout() {
    if (!confirm("Yakin ingin keluar?")) return;

    auth.signOut()
        .then(() => {
            window.location.href = "index.html";
        })
        .catch((error) => {
            alert("Gagal logout: " + error.message);
        });
}

function cekLogin() {
    loginFirebase();
}

auth.onAuthStateChanged(async function(user) {
    const sedangDiDashboard = document.body.classList.contains("dashboard-page");
    const sedangDiLogin = document.body.classList.contains("login-page");

    if (sedangDiDashboard) {
        if (!user) {
            window.location.href = "index.html";
            return;
        }

        currentUser = user;

        const namaUser = document.querySelector(".user-info h2");
        if (namaUser) {
            namaUser.innerText = user.email || "Pengguna";
        }

        try {
            await simpanProfilUser();
        } catch (error) {
            console.warn("Profil user belum bisa disimpan:", error);
        }

        initDashboard();

        try {
            await muatAtletDariCloud();
            await sinkronCloudKeLokal();
            renderRingkasanPremium();
            renderRiwayatPemain();
        } catch (error) {
            console.warn("Sinkron awal gagal:", error);
            muatAtletDariLokal();
            renderRingkasanPremium();
            renderRiwayatPemain();
        }
    }

    if (sedangDiLogin) {
        if (user) {
            currentUser = user;
            window.location.href = "dashboard.html";
        }
    }
});

// ==========================================
// 4. INIT DASHBOARD
// ==========================================
function initDashboard() {
    if (dashboardSudahInit) return;
    dashboardSudahInit = true;

    if (el("inputTanggal")) {
        el("inputTanggal").value = todayISO();
    }

    databasePemain = ambilAtletLokal();
    renderSemuaTampilanAtlet();
    hitungNilai(false);
    renderRingkasanPremium();

    setStatus("Siap. Pilih atlet, isi nilai, lalu klik SIMPAN.", "info");
    setPlayerStatus("Data atlet akan tersimpan khusus di akun login saat ini.", "info");

    if (el("searchPemain")) {
        el("searchPemain").addEventListener("input", () => filterPemain(filterAktif));
    }

    if (el("inputTanggal")) {
        el("inputTanggal").addEventListener("change", () => {
            kunciTerakhir = "";
            updateInfoPemain();
        });
    }

    if (el("inputPosisi")) {
        el("inputPosisi").addEventListener("change", () => {
            const posisi = normalisasiPosisi(el("inputPosisi").value);
            el("inputPosisi").value = posisi;

            if (el("displayPosisi")) {
                el("displayPosisi").innerText = posisi.toUpperCase();
            }

            hitungNilai(true);
        });
    }

    ["inputTeknik", "inputFisik", "inputTaktik", "inputMental"].forEach(id => {
        if (el(id)) {
            el(id).addEventListener("input", () => hitungNilai(true));
        }
    });

    if (el("inputCatatan")) {
        el("inputCatatan").addEventListener("input", () => {
            if (getSelectedPemain()) {
                setStatus("Catatan berubah. Klik SIMPAN agar tersimpan.", "warning");
            }
        });
    }
}

// ==========================================
// 5. NAVIGASI TAB
// ==========================================
function bukaTab(namaTab) {
    document.querySelectorAll('[id^="view-"]').forEach(item => item.style.display = "none");
    document.querySelectorAll(".tab-item").forEach(item => item.className = "tab-item");

    const view = el("view-" + namaTab);
    const btn = el("tab-" + namaTab);

    if (view) view.style.display = "block";

    if (btn) {
        if (namaTab === "prog") btn.className = "tab-item active";
        if (namaTab === "atlet") btn.className = "tab-item active atlet-theme";
        if (namaTab === "taktik") btn.className = "tab-item active taktik-theme";
        if (namaTab === "rapor") btn.className = "tab-item active rapor-theme";
    }

    if (namaTab === "atlet") {
        renderAtletTable();
        renderRingkasanPremium();
    }

    if (namaTab === "taktik") {
        setTimeout(renderTaktik, 100);
    }

    if (namaTab === "rapor") {
        filterPemain(filterAktif);
        hitungNilai(false);
        renderRingkasanPremium();
        renderRiwayatPemain();
    }

    if (namaTab === "prog") {
        renderRingkasanPremium();
    }
}

// ==========================================
// 6. MANAJEMEN ATLET
// ==========================================
function normalisasiKategori(kategori) {
    const val = cleanText(kategori).toLowerCase();

    if (val === "junior" || val === "jr") return "junior";
    if (val === "senior" || val === "sr") return "senior";

    return "-";
}

function normalisasiKelas(kelas) {
    let value = cleanText(kelas);

    if (!value) return "-";

    value = value.toUpperCase();
    value = value.replace(/\s+/g, " ");

    return value;
}

function angkaKelasDariTeks(kelas) {
    const value = normalisasiKelas(kelas);

    if (!value || value === "-") return null;

    const matchAngka = value.match(/\d+/);
    if (matchAngka) {
        return parseInt(matchAngka[0], 10);
    }

    const firstWord = value.split(" ")[0].replace(/[^IVXLCDM]/g, "");

    const romanMap = {
        "I": 1,
        "II": 2,
        "III": 3,
        "IV": 4,
        "V": 5,
        "VI": 6,
        "VII": 7,
        "VIII": 8,
        "IX": 9,
        "X": 10,
        "XI": 11,
        "XII": 12
    };

    if (romanMap[firstWord]) {
        return romanMap[firstWord];
    }

    return null;
}

function tentukanKategori(kelas, kategoriManual, jenjang) {
    const manual = normalisasiKategori(kategoriManual);

    if (manual === "junior" || manual === "senior") {
        return manual;
    }

    const kelasAngka = angkaKelasDariTeks(kelas);
    const jenjangBersih = cleanText(jenjang).toUpperCase();

    if (jenjangBersih === "SD" || jenjangBersih === "-") {
        if (kelasAngka >= 1 && kelasAngka <= 3) return "junior";
        if (kelasAngka >= 4 && kelasAngka <= 6) return "senior";
    }

    if (jenjangBersih === "SMP") {
        return "junior";
    }

    if (jenjangBersih === "SMA") {
        return "senior";
    }

    if (kelasAngka >= 1 && kelasAngka <= 3) return "junior";
    if (kelasAngka >= 4 && kelasAngka <= 6) return "senior";

    return "junior";
}

function normalisasiPosisi(posisi) {
    const val = cleanText(posisi).toLowerCase();

    if (!val || val === "-") return "-";
    if (val === "anchor") return "Anchor";
    if (val === "flank") return "Flank";
    if (val === "pivot") return "Pivot";
    if (val === "kiper" || val === "keeper" || val === "goalkeeper" || val === "penjaga gawang") return "Kiper";

    return "-";
}

function buatDataAtlet({ idLama, nama, kelas, jenjang, kategori, posisi, nomor }) {
    const namaBersih = cleanText(nama);
    const kelasBersih = normalisasiKelas(kelas);
    const jenjangBersih = cleanText(jenjang).toUpperCase() || "-";
    const kategoriFinal = tentukanKategori(kelasBersih, kategori, jenjangBersih);
    const posisiFinal = normalisasiPosisi(posisi);
    const nomorBersih = cleanText(nomor);

    if (!namaBersih) {
        throw new Error("Nama atlet wajib diisi.");
    }

    const id = idLama || buatPlayerId(namaBersih, kelasBersih, jenjangBersih);

    return {
        id: id,
        nama: namaBersih,
        kelas: kelasBersih,
        jenjang: jenjangBersih,
        kategori: kategoriFinal,
        posisi: posisiFinal,
        nomor: nomorBersih,
        updatedAtLocal: new Date().toISOString()
    };
}

function simpanAtletLokal(list) {
    localStorage.setItem(getLocalKeyPlayers(), JSON.stringify(list));
}

function ambilAtletLokal() {
    const raw = localStorage.getItem(getLocalKeyPlayers());

    if (!raw) return [];

    try {
        const data = JSON.parse(raw);
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.warn("Data atlet lokal rusak:", error);
        return [];
    }
}

function muatAtletDariLokal() {
    databasePemain = ambilAtletLokal();
    renderSemuaTampilanAtlet();
}

async function muatAtletDariCloud() {
    try {
        const snap = await getPlayersCollectionRef()
            .orderBy("nama", "asc")
            .limit(1000)
            .get();

        const list = [];

        snap.forEach(doc => {
            const data = doc.data();

            if (data && data.nama) {
                list.push({
                    id: data.id || doc.id,
                    nama: data.nama || "",
                    kelas: data.kelas || "-",
                    jenjang: data.jenjang || "-",
                    kategori: data.kategori || "junior",
                    posisi: data.posisi || "-",
                    nomor: data.nomor || "",
                    updatedAtLocal: data.updatedAtLocal || new Date().toISOString()
                });
            }
        });

        databasePemain = list;
        simpanAtletLokal(databasePemain);
        renderSemuaTampilanAtlet();

        if (list.length > 0) {
            setPlayerStatus("✅ Data atlet berhasil dimuat dari akun " + currentUser.email + ".", "success");
        } else {
            setPlayerStatus("Belum ada atlet di akun ini. Silakan tambah manual atau upload CSV.", "info");
        }
    } catch (error) {
        console.error("Gagal muat atlet:", error);
        setPlayerStatus("Cloud atlet belum bisa dibaca. Data lokal tetap ditampilkan jika ada.", "warning");
        muatAtletDariLokal();
    }
}

async function tambahAtletManual() {
    try {
        const editId = el("playerEditId")?.value || "";
        const kategoriSelect = el("playerKategori")?.value || "auto";

        const data = buatDataAtlet({
            idLama: editId || "",
            nama: el("playerNama")?.value,
            kelas: el("playerKelas")?.value,
            jenjang: el("playerJenjang")?.value,
            kategori: kategoriSelect === "auto" ? "" : kategoriSelect,
            posisi: el("playerPosisi")?.value,
            nomor: el("playerNomor")?.value
        });

        await simpanAtletKeCloud(data);

        if (editId) {
            setPlayerStatus("✅ Atlet berhasil diperbarui: " + data.nama, "success");
            alert("✅ Data atlet berhasil diperbarui:\n" + data.nama);
        } else {
            setPlayerStatus("✅ Atlet berhasil disimpan: " + data.nama, "success");
            alert("✅ Atlet berhasil disimpan:\n" + data.nama);
        }

        bersihkanFormAtlet();
    } catch (error) {
        alert("Gagal simpan atlet: " + error.message);
        setPlayerStatus("Gagal simpan atlet: " + error.message, "error");
    }
}

function editAtlet(playerId) {
    const atlet = databasePemain.find(p => p.id === playerId);

    if (!atlet) {
        alert("Atlet tidak ditemukan.");
        return;
    }

    bukaTab("atlet");

    if (el("playerEditId")) el("playerEditId").value = atlet.id;
    if (el("playerNama")) el("playerNama").value = atlet.nama || "";
    if (el("playerKelas")) el("playerKelas").value = atlet.kelas === "-" ? "" : atlet.kelas || "";
    if (el("playerJenjang")) el("playerJenjang").value = atlet.jenjang || "-";
    if (el("playerKategori")) el("playerKategori").value = atlet.kategori || "auto";
    if (el("playerPosisi")) el("playerPosisi").value = atlet.posisi || "-";
    if (el("playerNomor")) el("playerNomor").value = atlet.nomor || "";

    if (el("judulFormAtlet")) {
        el("judulFormAtlet").innerText = "✏️ Edit Atlet / Siswa";
    }

    if (el("btnSimpanAtlet")) {
        el("btnSimpanAtlet").innerHTML = "💾 UPDATE ATLET";
    }

    if (el("btnBatalEditAtlet")) {
        el("btnBatalEditAtlet").style.display = "block";
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    setPlayerStatus("Mode edit aktif untuk: " + atlet.nama, "info");
}

function batalEditAtlet() {
    bersihkanFormAtlet();
    setPlayerStatus("Mode edit dibatalkan.", "info");
}

function bersihkanFormAtlet() {
    if (el("playerEditId")) el("playerEditId").value = "";
    if (el("playerNama")) el("playerNama").value = "";
    if (el("playerKelas")) el("playerKelas").value = "";
    if (el("playerJenjang")) el("playerJenjang").value = "-";
    if (el("playerKategori")) el("playerKategori").value = "auto";
    if (el("playerPosisi")) el("playerPosisi").value = "-";
    if (el("playerNomor")) el("playerNomor").value = "";

    if (el("judulFormAtlet")) {
        el("judulFormAtlet").innerText = "➕ Tambah Atlet / Siswa Manual";
    }

    if (el("btnSimpanAtlet")) {
        el("btnSimpanAtlet").innerHTML = "💾 SIMPAN ATLET";
    }

    if (el("btnBatalEditAtlet")) {
        el("btnBatalEditAtlet").style.display = "none";
    }
}

async function simpanAtletKeCloud(data) {
    const existingIndex = databasePemain.findIndex(p => p.id === data.id);

    if (existingIndex >= 0) {
        databasePemain[existingIndex] = data;
    } else {
        databasePemain.push(data);
    }

    databasePemain.sort((a, b) => {
        const kelasA = String(a.kelas || "");
        const kelasB = String(b.kelas || "");
        const kelasCompare = kelasA.localeCompare(kelasB, undefined, { numeric: true, sensitivity: "base" });
        if (kelasCompare !== 0) return kelasCompare;
        return String(a.nama || "").localeCompare(String(b.nama || ""));
    });

    simpanAtletLokal(databasePemain);
    renderSemuaTampilanAtlet();

    const ref = getPlayerRef(data.id);
    const cek = await ref.get();

    const dataCloud = {
        ...data,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (!cek.exists) {
        dataCloud.createdAt = firebase.firestore.FieldValue.serverTimestamp();
    }

    await ref.set(dataCloud, { merge: true });
}

function renderSemuaTampilanAtlet() {
    filterPemain(filterAktif);
    renderAtletTable();
    renderRingkasanPremium();
}

function renderAtletTable() {
    const tbody = el("atletTableBody");
    if (!tbody) return;

    const keyword = cleanText(el("searchAtletTable")?.value).toLowerCase();
    const kategoriFilter = el("filterAtletKategori")?.value || "semua";
    const jenjangFilter = el("filterAtletJenjang")?.value || "semua";

    let list = [...databasePemain];

    if (keyword) {
        list = list.filter(p => {
            return String(p.nama || "").toLowerCase().includes(keyword)
                || String(p.kelas || "").toLowerCase().includes(keyword)
                || String(p.jenjang || "").toLowerCase().includes(keyword)
                || String(p.nomor || "").toLowerCase().includes(keyword)
                || String(p.posisi || "").toLowerCase().includes(keyword);
        });
    }

    if (kategoriFilter !== "semua") {
        list = list.filter(p => p.kategori === kategoriFilter);
    }

    if (jenjangFilter !== "semua") {
        list = list.filter(p => p.jenjang === jenjangFilter);
    }

    if (!list.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="table-empty">Belum ada atlet yang cocok.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = list.map(p => {
        const badgeClass = p.kategori === "-" ? "kosong" : p.kategori;

        return `
            <tr>
                <td><strong>${escapeHTML(p.nama)}</strong></td>
                <td>${escapeHTML(p.kelas || "-")}</td>
                <td>${escapeHTML(p.jenjang || "-")}</td>
                <td><span class="table-badge ${badgeClass}">${escapeHTML(p.kategori || "-")}</span></td>
                <td>${escapeHTML(p.posisi || "-")}</td>
                <td>${escapeHTML(p.nomor || "-")}</td>
                <td>
                    <button class="table-btn" onclick="pakaiAtletUntukRapor('${p.id}')">Rapor</button>
                    <button class="table-btn" onclick="editAtlet('${p.id}')">Edit</button>
                    <button class="table-btn danger" onclick="hapusAtlet('${p.id}')">Hapus</button>
                </td>
            </tr>
        `;
    }).join("");
}

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function pakaiAtletUntukRapor(playerId) {
    const atlet = databasePemain.find(p => p.id === playerId);

    if (!atlet) {
        alert("Atlet tidak ditemukan.");
        return;
    }

    bukaTab("rapor");

    setTimeout(() => {
        const select = el("inputNamaPemain");
        if (!select) return;

        filterPemain("semua");
        select.value = atlet.id;

        if (el("inputPosisi")) {
            el("inputPosisi").value = atlet.posisi || "-";
        }

        kunciTerakhir = "";
        updateInfoPemain();
    }, 100);
}

async function hapusAtlet(playerId) {
    const atlet = databasePemain.find(p => p.id === playerId);

    if (!atlet) return;

    if (!confirm("Hapus atlet: " + atlet.nama + "?\nNilai rapor yang sudah tersimpan tidak ikut terhapus.")) {
        return;
    }

    try {
        databasePemain = databasePemain.filter(p => p.id !== playerId);
        simpanAtletLokal(databasePemain);
        renderSemuaTampilanAtlet();

        await getPlayerRef(playerId).delete();

        if (el("playerEditId")?.value === playerId) {
            batalEditAtlet();
        }

        setPlayerStatus("✅ Atlet berhasil dihapus: " + atlet.nama, "success");
    } catch (error) {
        alert("Gagal hapus atlet: " + error.message);
        setPlayerStatus("Gagal hapus atlet: " + error.message, "error");
    }
}

async function hapusSemuaAtlet() {
    if (!databasePemain.length) {
        alert("Belum ada atlet untuk dihapus.");
        return;
    }

    const yakin = confirm(
        "Yakin hapus SEMUA atlet di akun ini?\n\n" +
        "Catatan: nilai rapor tidak ikut terhapus, hanya daftar atletnya."
    );

    if (!yakin) return;

    try {
        const batchLimit = 400;

        for (let i = 0; i < databasePemain.length; i += batchLimit) {
            const batch = db.batch();
            const bagian = databasePemain.slice(i, i + batchLimit);

            bagian.forEach(p => {
                batch.delete(getPlayerRef(p.id));
            });

            await batch.commit();
        }

        databasePemain = [];
        simpanAtletLokal(databasePemain);
        renderSemuaTampilanAtlet();
        batalEditAtlet();

        setPlayerStatus("✅ Semua atlet berhasil dihapus.", "success");
    } catch (error) {
        alert("Gagal hapus semua atlet: " + error.message);
        setPlayerStatus("Gagal hapus semua atlet: " + error.message, "error");
    }
}

// ==========================================
// 7. IMPORT MASSAL ATLET CSV
// ==========================================
function downloadTemplateAtlet() {
    const csv = [
        "nama,kelas,jenjang,kategori,posisi,nomor",
        "Ahmad Futsal,,,,,",
        "Budi Kiper,,,,,",
        "Candra Flank,,,,,",
        "Dimas Senior,4B,SD,,Anchor,6",
        "Rizky SMP,7A,SMP,junior,Flank,11",
        "Andi SMA,X IPA 1,SMA,senior,Pivot,9"
    ].join("\n");

    downloadText("Template_Atlet_FutsalPro.csv", csv, "text/csv");
}

function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let insideQuote = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];

        if (char === '"' && insideQuote && next === '"') {
            cell += '"';
            i++;
        } else if (char === '"') {
            insideQuote = !insideQuote;
        } else if (char === "," && !insideQuote) {
            row.push(cell);
            cell = "";
        } else if ((char === "\n" || char === "\r") && !insideQuote) {
            if (char === "\r" && next === "\n") i++;

            row.push(cell);

            if (row.some(v => cleanText(v) !== "")) {
                rows.push(row);
            }

            row = [];
            cell = "";
        } else {
            cell += char;
        }
    }

    row.push(cell);

    if (row.some(v => cleanText(v) !== "")) {
        rows.push(row);
    }

    return rows;
}

function headerIndex(headers, name) {
    return headers.findIndex(h => cleanText(h).toLowerCase() === name);
}

function importAtletMassal(input) {
    const file = input.files && input.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = async function(event) {
        try {
            const text = event.target.result;
            const rows = parseCSV(text);

            if (rows.length < 2) {
                throw new Error("CSV kosong atau tidak memiliki data.");
            }

            const headers = rows[0].map(h => cleanText(h).toLowerCase());

            const idxNama = headerIndex(headers, "nama");
            const idxKelas = headerIndex(headers, "kelas");
            const idxJenjang = headerIndex(headers, "jenjang");
            const idxKategori = headerIndex(headers, "kategori");
            const idxPosisi = headerIndex(headers, "posisi");
            const idxNomor = headerIndex(headers, "nomor");

            if (idxNama === -1) {
                throw new Error("Kolom 'nama' wajib ada.");
            }

            const dataAtlet = [];

            for (let i = 1; i < rows.length; i++) {
                const row = rows[i];

                const nama = row[idxNama] || "";
                const kelas = idxKelas >= 0 ? row[idxKelas] : "";
                const jenjang = idxJenjang >= 0 ? row[idxJenjang] : "-";
                const kategori = idxKategori >= 0 ? row[idxKategori] : "";
                const posisi = idxPosisi >= 0 ? row[idxPosisi] : "-";
                const nomor = idxNomor >= 0 ? row[idxNomor] : "";

                if (!cleanText(nama)) continue;

                dataAtlet.push(buatDataAtlet({
                    nama,
                    kelas,
                    jenjang,
                    kategori,
                    posisi,
                    nomor
                }));
            }

            if (!dataAtlet.length) {
                throw new Error("Tidak ada atlet valid di file CSV. Pastikan kolom nama terisi.");
            }

            await simpanBanyakAtlet(dataAtlet);

            alert("✅ Upload berhasil. Total atlet masuk: " + dataAtlet.length);
            setPlayerStatus("✅ Upload massal berhasil. Total atlet masuk: " + dataAtlet.length, "success");
        } catch (error) {
            alert("❌ Upload gagal: " + error.message);
            setPlayerStatus("Upload gagal: " + error.message, "error");
        } finally {
            input.value = "";
        }
    };

    reader.readAsText(file);
}

async function simpanBanyakAtlet(list) {
    const gabungan = [...databasePemain];

    list.forEach(item => {
        const index = gabungan.findIndex(p => p.id === item.id);

        if (index >= 0) {
            gabungan[index] = item;
        } else {
            gabungan.push(item);
        }
    });

    gabungan.sort((a, b) => {
        const kelasA = String(a.kelas || "");
        const kelasB = String(b.kelas || "");
        const kelasCompare = kelasA.localeCompare(kelasB, undefined, { numeric: true, sensitivity: "base" });
        if (kelasCompare !== 0) return kelasCompare;
        return String(a.nama || "").localeCompare(String(b.nama || ""));
    });

    databasePemain = gabungan;
    simpanAtletLokal(databasePemain);
    renderSemuaTampilanAtlet();

    const batchLimit = 400;

    for (let i = 0; i < list.length; i += batchLimit) {
        const batch = db.batch();
        const bagian = list.slice(i, i + batchLimit);

        bagian.forEach(item => {
            const ref = getPlayerRef(item.id);

            batch.set(ref, {
                ...item,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        });

        await batch.commit();
    }
}

function backupAtlet() {
    const backup = {
        app: "FutsalPro Premium",
        tipe: "backup_atlet",
        versi: "7.0-edit-atlet",
        user: currentUser ? {
            uid: currentUser.uid,
            email: currentUser.email
        } : null,
        dibuat: new Date().toISOString(),
        atlet: databasePemain
    };

    downloadText(
        "Backup_Atlet_FutsalPro_" + todayISO() + ".json",
        JSON.stringify(backup, null, 2),
        "application/json"
    );
}

function restoreAtlet(input) {
    const file = input.files && input.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = async function(event) {
        try {
            const backup = JSON.parse(event.target.result);
            const list = Array.isArray(backup) ? backup : (backup.atlet || backup.players || []);

            if (!Array.isArray(list)) {
                throw new Error("Format backup atlet tidak cocok.");
            }

            const dataAtlet = list
                .filter(item => item && item.nama)
                .map(item => buatDataAtlet({
                    idLama: item.id || "",
                    nama: item.nama,
                    kelas: item.kelas,
                    jenjang: item.jenjang,
                    kategori: item.kategori,
                    posisi: item.posisi,
                    nomor: item.nomor
                }));

            if (!dataAtlet.length) {
                throw new Error("Tidak ada data atlet valid di file backup.");
            }

            await simpanBanyakAtlet(dataAtlet);

            alert("✅ Restore atlet berhasil. Total atlet masuk: " + dataAtlet.length);
            setPlayerStatus("✅ Restore atlet berhasil. Total atlet masuk: " + dataAtlet.length, "success");
        } catch (error) {
            alert("❌ Restore atlet gagal: " + error.message);
            setPlayerStatus("Restore atlet gagal: " + error.message, "error");
        } finally {
            input.value = "";
        }
    };

    reader.readAsText(file);
}

// ==========================================
// 8. RAPOR - FILTER ATLET
// ==========================================
function filterPemain(kategori) {
    filterAktif = kategori;

    document.querySelectorAll(".btn-filter").forEach(btn => btn.classList.remove("active"));

    const btnAktif = el("btn-" + kategori);
    if (btnAktif) btnAktif.classList.add("active");

    const select = el("inputNamaPemain");
    if (!select) return;

    const pencarian = cleanText(el("searchPemain")?.value).toLowerCase();

    const list = databasePemain
        .filter(p => kategori === "semua" || p.kategori === kategori)
        .filter(p => {
            const gabung = [
                p.nama,
                p.kelas,
                p.jenjang,
                p.kategori,
                p.posisi,
                p.nomor
            ].join(" ").toLowerCase();

            return !pencarian || gabung.includes(pencarian);
        });

    const nilaiSebelum = select.value;

    if (!databasePemain.length) {
        select.innerHTML = '<option selected disabled>-- Belum Ada Atlet --</option>';
    } else {
        select.innerHTML = '<option selected disabled>-- Pilih Atlet --</option>';
    }

    list.forEach(p => {
        const opt = document.createElement("option");

        opt.value = p.id;
        opt.textContent = p.nama + " - " + (p.jenjang || "-") + " Kelas " + (p.kelas || "-") + " (" + p.kategori + ")";

        select.appendChild(opt);
    });

    if ([...select.options].some(opt => opt.value === nilaiSebelum)) {
        select.value = nilaiSebelum;
    }

    const jumlah = el("jumlahPemainTampil");
    if (jumlah) {
        jumlah.innerText = list.length + " atlet tampil";
    }
}

function getSelectedPemain() {
    const select = el("inputNamaPemain");

    if (!select || !select.value || select.value.includes("--")) {
        return null;
    }

    const atlet = databasePemain.find(p => p.id === select.value);

    if (!atlet) return null;

    return {
        id: atlet.id,
        nama: atlet.nama,
        kelas: atlet.kelas || "-",
        jenjang: atlet.jenjang || "-",
        kategori: atlet.kategori || "junior",
        posisi: atlet.posisi || "-",
        nomor: atlet.nomor || ""
    };
}

function updateInfoPemain() {
    const pemain = getSelectedPemain();
    const tanggal = el("inputTanggal")?.value || todayISO();

    if (!pemain) {
        resetFormRapor();
        return;
    }

    if (el("displayNama")) el("displayNama").innerText = pemain.nama;
    if (el("displayKelas")) el("displayKelas").innerText = (pemain.jenjang || "-") + " - KELAS " + (pemain.kelas || "-");

    if (el("inputPosisi") && pemain.posisi) {
        el("inputPosisi").value = pemain.posisi;
    }

    const posisi = el("inputPosisi")?.value || pemain.posisi || "-";

    if (el("displayPosisi")) el("displayPosisi").innerText = posisi.toUpperCase();

    const kunciSekarang = pemain.id + "|" + tanggal;

    if (kunciSekarang !== kunciTerakhir) {
        kunciTerakhir = kunciSekarang;
        ambilDataRapor(pemain, tanggal);
    } else {
        hitungNilai(false);
    }
}

// ==========================================
// 9. RAPOR - HITUNG & FORM
// ==========================================
function resetNilaiLokal(val = 0) {
    ["inputTeknik", "inputFisik", "inputTaktik", "inputMental"].forEach(id => {
        if (el(id)) el(id).value = val;
    });

    if (el("inputCatatan")) {
        el("inputCatatan").value = "";
    }
}

function resetFormRapor() {
    sedangMemuat = true;

    resetNilaiLokal(0);

    if (el("displayNama")) el("displayNama").innerText = "Nama Atlet";
    if (el("displayKelas")) el("displayKelas").innerText = "KELAS";
    if (el("displayPosisi")) el("displayPosisi").innerText = "POSISI";

    sedangMemuat = false;

    hitungNilai(false);

    if (!databasePemain.length) {
        setStatus("Belum ada atlet. Buka menu ATLET untuk tambah atau upload CSV.", "warning");
    } else {
        setStatus("Pilih atlet untuk mulai menilai.", "info");
    }
}

function isiFormDariData(data) {
    sedangMemuat = true;

    if (el("inputTeknik")) el("inputTeknik").value = data.teknik || 0;
    if (el("inputFisik")) el("inputFisik").value = data.fisik || 0;
    if (el("inputTaktik")) el("inputTaktik").value = data.taktik || 0;
    if (el("inputMental")) el("inputMental").value = data.mental || 0;

    if (el("inputPosisi") && data.posisi) {
        el("inputPosisi").value = data.posisi;
    }

    if (el("inputCatatan")) {
        el("inputCatatan").value = data.catatan || "";
    }

    if (el("displayPosisi")) {
        el("displayPosisi").innerText = (data.posisi || el("inputPosisi")?.value || "-").toUpperCase();
    }

    sedangMemuat = false;

    hitungNilai(false);
}

function hitungNilai(tandaiBelumSimpan = true) {
    const teknik = angka("inputTeknik");
    const fisik = angka("inputFisik");
    const taktik = angka("inputTaktik");
    const mental = angka("inputMental");

    const rata = Math.round((teknik + fisik + taktik + mental) / 4);
    const grade = getGrade(rata);

    const dataTampilan = {
        labelTeknik: teknik,
        labelFisik: fisik,
        labelTaktik: taktik,
        labelMental: mental,
        valTeknik: teknik,
        valFisik: fisik,
        valTaktik: taktik,
        valMental: mental,
        bigScoreVal: rata
    };

    Object.entries(dataTampilan).forEach(([id, value]) => {
        if (el(id)) el(id).innerText = value;
    });

    if (el("gradeVal")) {
        el("gradeVal").innerText = grade;
        el("gradeVal").style.color = getGradeColor(grade);
    }

    renderCoachPremium(teknik, fisik, taktik, mental, rata, grade);

    if (!sedangMemuat && tandaiBelumSimpan && getSelectedPemain()) {
        setStatus("Ada perubahan nilai. Klik SIMPAN agar tidak hilang.", "warning");
    }
}

function buatDataRapor() {
    const pemain = getSelectedPemain();

    if (!pemain) {
        return null;
    }

    const tanggal = el("inputTanggal")?.value || todayISO();

    const teknik = angka("inputTeknik");
    const fisik = angka("inputFisik");
    const taktik = angka("inputTaktik");
    const mental = angka("inputMental");

    const rata = Math.round((teknik + fisik + taktik + mental) / 4);
    const grade = getGrade(rata);
    const raporId = buatRaporIdDariAtlet(pemain, tanggal);

    return {
        id: raporId,
        nama: pemain.nama,
        kelas: String(pemain.kelas || "-"),
        kategori: pemain.kategori || "junior",
        tanggal: tanggal,
        posisi: el("inputPosisi")?.value || pemain.posisi || "-",
        teknik: teknik,
        fisik: fisik,
        taktik: taktik,
        mental: mental,
        rata: rata,
        grade: grade,
        catatan: el("inputCatatan")?.value || "",
        rekomendasi: buatRekomendasi(teknik, fisik, taktik, mental),
        updatedAtLocal: new Date().toISOString()
    };
}

// ==========================================
// 10. SIMPAN & AMBIL RAPOR
// ==========================================
function simpanLokalRapor(data) {
    if (!data || !data.id) return;
    localStorage.setItem(localKeyRaporById(data.id), JSON.stringify(data));
}

function ambilLokalRapor(pemain, tanggal) {
    if (!pemain) return null;

    const raporId = buatRaporIdDariAtlet(pemain, tanggal);
    const raw = localStorage.getItem(localKeyRaporById(raporId));

    if (!raw) return null;

    try {
        return JSON.parse(raw);
    } catch (error) {
        console.warn("Data rapor lokal rusak:", error);
        return null;
    }
}

function semuaDataLokal() {
    const prefix = getLocalPrefixRapor();
    const data = [];

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key && key.startsWith(prefix)) {
            try {
                data.push(JSON.parse(localStorage.getItem(key)));
            } catch (error) {
                console.warn("Lewati data rusak:", key, error);
            }
        }
    }

    return data.sort((a, b) => {
        const aa = String(a.updatedAtLocal || a.tanggal || "");
        const bb = String(b.updatedAtLocal || b.tanggal || "");
        return bb.localeCompare(aa);
    });
}

function dataRaporMilikAtletAktif() {
    if (!databasePemain.length) {
        return [];
    }

    const atletIdSet = new Set(databasePemain.map(p => p.id));
    const namaSet = new Set(databasePemain.map(p => cleanText(p.nama).toLowerCase()));

    return semuaDataLokal().filter(item => {
        if (!item || !item.id || !item.nama) return false;

        const cocokId = [...atletIdSet].some(id => String(item.id).startsWith(id + "__"));
        const cocokNama = namaSet.has(cleanText(item.nama).toLowerCase());

        return cocokId || cocokNama;
    });
}

function angkaKelasUntukUrut(kelas) {
    const text = String(kelas || "").toUpperCase();
    const angka = text.match(/\d+/);

    if (angka) return Number(angka[0]);
    if (/\bXII\b/.test(text)) return 12;
    if (/\bXI\b/.test(text)) return 11;
    if (/\bX\b/.test(text)) return 10;

    return 999;
}

function bandingkanKelasNamaTanggal(a, b) {
    const kelasA = String(a.kelas || "-");
    const kelasB = String(b.kelas || "-");
    const angkaA = angkaKelasUntukUrut(kelasA);
    const angkaB = angkaKelasUntukUrut(kelasB);

    if (angkaA !== angkaB) return angkaA - angkaB;

    const kelasCompare = kelasA.localeCompare(kelasB, undefined, { numeric: true, sensitivity: "base" });
    if (kelasCompare !== 0) return kelasCompare;

    const namaCompare = String(a.nama || "").localeCompare(String(b.nama || ""), undefined, { numeric: true, sensitivity: "base" });
    if (namaCompare !== 0) return namaCompare;

    return String(a.tanggal || "").localeCompare(String(b.tanggal || ""));
}

function getAtletUntukRapor(item) {
    if (!item) return null;

    const byId = databasePemain.find(p => String(item.id || "").startsWith(p.id + "__"));
    if (byId) return byId;

    const nama = cleanText(item.nama).toLowerCase();
    return databasePemain.find(p => cleanText(p.nama).toLowerCase() === nama) || null;
}

function getKunciAtletRapor(item) {
    const atlet = getAtletUntukRapor(item);

    if (atlet && atlet.id) {
        return "id:" + atlet.id;
    }

    return [
        "nama",
        cleanText(item?.nama).toLowerCase(),
        cleanText(item?.kelas).toLowerCase()
    ].join(":");
}

function pilihRaporTerbaru(a, b) {
    const waktuA = String(a.updatedAtLocal || a.tanggal || "");
    const waktuB = String(b.updatedAtLocal || b.tanggal || "");

    return waktuB.localeCompare(waktuA) > 0 ? b : a;
}

function dataRaporSesuaiFilterAktif() {
    return dataRaporMilikAtletAktif()
        .map(item => {
            const atlet = getAtletUntukRapor(item);

            return {
                ...item,
                kelas: item.kelas || atlet?.kelas || "-",
                kategori: atlet?.kategori || item.kategori || "-"
            };
        })
        .filter(item => filterAktif === "semua" || item.kategori === filterAktif)
        .sort(bandingkanKelasNamaTanggal);
}

function dataRaporTerbaruPerAtletSesuaiFilterAktif() {
    const map = {};

    dataRaporSesuaiFilterAktif().forEach(item => {
        const key = getKunciAtletRapor(item);

        if (!map[key]) {
            map[key] = item;
            return;
        }

        map[key] = pilihRaporTerbaru(map[key], item);
    });

    return Object.values(map).sort(bandingkanKelasNamaTanggal);
}

async function simpanKeCloud() {
    const data = buatDataRapor();

    if (!data) {
        alert("Pilih atlet dulu sebelum menyimpan nilai rapor.");
        return;
    }

    try {
        getCurrentUser();
    } catch (error) {
        alert("Kamu belum login. Silakan login ulang.");
        window.location.href = "index.html";
        return;
    }

    setSavingState(true);
    setStatus("Menyimpan data rapor...", "info");

    simpanLokalRapor(data);

    try {
        const ref = getRaporRef(data.id);
        const cek = await ref.get();

        const dataCloud = {
            ...data,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        if (!cek.exists) {
            dataCloud.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        }

        await ref.set(dataCloud, { merge: true });

        setStatus("✅ Rapor tersimpan aman di akun: " + currentUser.email, "success");
        alert("✅ BERHASIL DISIMPAN!\nData " + data.nama + " tersimpan di akun " + currentUser.email + ".");
    } catch (error) {
        console.error("Gagal simpan cloud:", error);
        setStatus("⚠️ Tersimpan lokal, tetapi cloud gagal: " + error.message, "warning");
        alert("⚠️ Data tersimpan lokal di browser, tetapi gagal ke Firebase:\n" + error.message);
    } finally {
        setSavingState(false);
        renderRiwayatPemain();
        renderRingkasanPremium();
    }
}

async function ambilDataRapor(pemain, tanggal) {
    if (!pemain || !tanggal) return;

    sedangMemuat = true;
    resetNilaiLokal(0);
    sedangMemuat = false;

    hitungNilai(false);
    setStatus("Mencari data " + pemain.nama + " tanggal " + tanggal + "...", "info");

    const dataLokal = ambilLokalRapor(pemain, tanggal);

    if (dataLokal) {
        isiFormDariData(dataLokal);
        setStatus("✅ Data ditemukan dari backup lokal.", "success");
    }

    try {
        const docId = buatRaporIdDariAtlet(pemain, tanggal);
        const snap = await getRaporRef(docId).get();

        if (snap.exists) {
            const dataCloud = snap.data();

            isiFormDariData(dataCloud);
            simpanLokalRapor({
                ...dataCloud,
                updatedAtLocal: dataCloud.updatedAtLocal || new Date().toISOString()
            });

            setStatus("✅ Data berhasil dimuat dari Firebase.", "success");
            renderRiwayatPemain();
            renderRingkasanPremium();
        } else if (!dataLokal) {
            setStatus("Belum ada nilai untuk atlet dan tanggal ini. Silakan input lalu SIMPAN.", "info");
        }
    } catch (error) {
        console.error("Gagal ambil cloud:", error);

        if (!dataLokal) {
            setStatus("Cloud belum bisa dibaca. Data baru akan tersimpan lokal dulu.", "warning");
        }
    }
}

async function sinkronCloudKeLokal() {
    if (!currentUser) return;

    const snap = await db
        .collection("users")
        .doc(currentUser.uid)
        .collection("rapor_pemain")
        .limit(1000)
        .get();

    snap.forEach(doc => {
        const data = doc.data();

        if (data && data.nama && data.tanggal && data.id) {
            simpanLokalRapor({
                ...data,
                updatedAtLocal: data.updatedAtLocal || new Date().toISOString()
            });
        }
    });
}

function muatDataManual() {
    const pemain = getSelectedPemain();

    if (!pemain) {
        alert("Pilih atlet dulu.");
        return;
    }

    const tanggal = el("inputTanggal")?.value || todayISO();
    ambilDataRapor(pemain, tanggal);
}

function resetNilaiSaatIni() {
    if (!getSelectedPemain()) {
        alert("Pilih atlet dulu.");
        return;
    }

    if (!confirm("Reset nilai di form ini ke 0? Data yang sudah tersimpan tidak ikut terhapus.")) {
        return;
    }

    sedangMemuat = true;
    resetNilaiLokal(0);
    sedangMemuat = false;

    hitungNilai(true);
    setStatus("Form direset. Klik SIMPAN bila ingin menyimpan nilai 0.", "warning");
}

// ==========================================
// 11. COACH PREMIUM
// ==========================================
function buatRekomendasi(teknik, fisik, taktik, mental) {
    const nilai = [
        {
            key: "Teknik",
            val: teknik,
            saran: "latihan passing, kontrol bola, dribbling, dan first touch"
        },
        {
            key: "Fisik",
            val: fisik,
            saran: "latihan stamina, sprint pendek, agility ladder, dan core strength"
        },
        {
            key: "Taktik",
            val: taktik,
            saran: "latihan rotasi, marking, transisi menyerang-bertahan, dan positioning"
        },
        {
            key: "Mental",
            val: mental,
            saran: "latihan disiplin, fokus, komunikasi, percaya diri, dan kerja sama"
        }
    ].sort((a, b) => a.val - b.val);

    const terendah = nilai[0];
    const terbaik = nilai[nilai.length - 1];

    if (terendah.val === 0 && terbaik.val === 0) {
        return "Belum ada nilai. Isi slider penilaian terlebih dahulu.";
    }

    return "Fokus utama: " + terendah.key + " perlu ditingkatkan melalui " + terendah.saran + ". Kekuatan atlet saat ini: " + terbaik.key + ".";
}

function renderCoachPremium(teknik, fisik, taktik, mental, rata, grade) {
    const rekom = buatRekomendasi(teknik, fisik, taktik, mental);
    const narasi = el("coachNarasi");
    const rekomBox = el("rekomendasiLatihan");
    const progress = el("scoreProgressFill");

    if (narasi) {
        let level = "Belum dinilai";

        if (rata >= 90) level = "Elite / sangat siap bertanding";
        else if (rata >= 80) level = "Bagus / siap dikembangkan";
        else if (rata >= 70) level = "Cukup / butuh konsistensi";
        else if (rata > 0) level = "Perlu pembinaan khusus";

        narasi.innerText = "Grade " + grade + " - " + level + ". Rata-rata " + rata + ". " + rekom;
    }

    if (rekomBox) {
        rekomBox.innerText = rekom;
    }

    if (progress) {
        progress.style.width = rata + "%";
    }
}

// ==========================================
// 12. RIWAYAT & RINGKASAN
// ==========================================
function renderRiwayatPemain() {
    const wrap = el("riwayatList");

    if (!wrap) return;

    const pemain = getSelectedPemain();

    if (!pemain) {
        wrap.innerHTML = '<div class="empty-state">Pilih atlet untuk melihat riwayat.</div>';
        return;
    }

    const data = dataRaporMilikAtletAktif()
        .filter(item => {
            const cocokId = String(item.id || "").startsWith(pemain.id + "__");
            const cocokNama = cleanText(item.nama).toLowerCase() === cleanText(pemain.nama).toLowerCase();
            return cocokId || cocokNama;
        })
        .slice(0, 6);

    if (!data.length) {
        wrap.innerHTML = '<div class="empty-state">Belum ada riwayat nilai tersimpan.</div>';
        return;
    }

    wrap.innerHTML = data.map(item => `
        <button class="history-item" onclick="pilihRiwayat('${item.tanggal}')">
            <span>${item.tanggal}</span>
            <strong>${item.rata || 0}</strong>
            <em>${item.grade || '-'}</em>
        </button>
    `).join("");
}

function pilihRiwayat(tanggal) {
    if (el("inputTanggal")) {
        el("inputTanggal").value = tanggal;
    }

    const pemain = getSelectedPemain();

    if (pemain) {
        kunciTerakhir = "";
        updateInfoPemain();
    }
}

function renderRingkasanPremium() {
    const dataRapor = dataRaporMilikAtletAktif();
    const totalRapor = dataRapor.length;
    const totalAtlet = databasePemain.length;

    const rata = totalRapor
        ? Math.round(dataRapor.reduce((sum, item) => sum + (parseInt(item.rata) || 0), 0) / totalRapor)
        : 0;

    const terbaik = dataRapor.length
        ? dataRapor.reduce((a, b) => (parseInt(a.rata) || 0) > (parseInt(b.rata) || 0) ? a : b)
        : null;

    if (el("summaryAtlet")) el("summaryAtlet").innerText = totalAtlet;
    if (el("summaryTotal")) el("summaryTotal").innerText = totalRapor;
    if (el("summaryRata")) el("summaryRata").innerText = rata;
    if (el("summaryBest")) el("summaryBest").innerText = terbaik ? terbaik.nama + " (" + terbaik.rata + ")" : "-";
}

// ==========================================
// 13. EXPORT, BACKUP, RESTORE RAPOR
// ==========================================
function escapeCSV(value) {
    const text = String(value ?? "");
    return '"' + text.replace(/"/g, '""') + '"';
}

function dataKeCSV(data) {
    const header = [
        "Tanggal",
        "Nama",
        "Kelas",
        "Kategori",
        "Posisi",
        "Teknik",
        "Fisik",
        "Taktik",
        "Mental",
        "Rata-rata",
        "Grade",
        "Catatan",
        "Rekomendasi"
    ];

    const rows = data.map(item => [
        item.tanggal,
        item.nama,
        item.kelas,
        item.kategori,
        item.posisi,
        item.teknik,
        item.fisik,
        item.taktik,
        item.mental,
        item.rata,
        item.grade,
        item.catatan || "",
        item.rekomendasi || ""
    ]);

    return [header, ...rows]
        .map(row => row.map(escapeCSV).join(","))
        .join("\n");
}

function downloadText(filename, content, mime = "text/plain") {
    const blob = new Blob([content], { type: mime + ";charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

function downloadCSV() {
    const data = buatDataRapor();

    if (!data) {
        alert("Pilih atlet dulu.");
        return;
    }

    downloadText(
        "Rapor_" + data.nama.replace(/\s+/g, "_") + "_" + data.tanggal + ".csv",
        dataKeCSV([data]),
        "text/csv"
    );
}

function downloadSemuaCSV() {
    const data = dataRaporTerbaruPerAtletSesuaiFilterAktif();

    if (!data.length) {
        const labelKosong = filterAktif === "semua" ? "semua kategori" : filterAktif;
        alert("Belum ada data rapor untuk filter " + labelKosong + ".");
        return;
    }

    const labelFilter = filterAktif === "semua" ? "Semua" : filterAktif.charAt(0).toUpperCase() + filterAktif.slice(1);

    downloadText("Rapor_" + labelFilter + "_Terbaru_FutsalPro.csv", dataKeCSV(data), "text/csv");
}

function backupData() {
    const backup = {
        app: "FutsalPro Premium",
        tipe: "backup_rapor",
        versi: "7.0-edit-atlet",
        user: currentUser ? {
            uid: currentUser.uid,
            email: currentUser.email
        } : null,
        dibuat: new Date().toISOString(),
        atlet: databasePemain,
        rapor: dataRaporMilikAtletAktif()
    };

    downloadText(
        "Backup_Rapor_FutsalPro_" + todayISO() + ".json",
        JSON.stringify(backup, null, 2),
        "application/json"
    );
}

function restoreData(input) {
    const file = input.files && input.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(event) {
        try {
            const backup = JSON.parse(event.target.result);
            const rapor = Array.isArray(backup) ? backup : (backup.rapor || []);

            if (!Array.isArray(rapor)) {
                throw new Error("Format backup rapor tidak cocok.");
            }

            rapor.forEach(item => {
                if (item.nama && item.tanggal && item.id) {
                    simpanLokalRapor(item);
                }
            });

            alert("✅ Restore rapor berhasil. Total data masuk: " + rapor.length);

            renderRingkasanPremium();
            renderRiwayatPemain();
            muatDataManual();
        } catch (error) {
            alert("❌ Restore rapor gagal: " + error.message);
        } finally {
            input.value = "";
        }
    };

    reader.readAsText(file);
}

// ==========================================
// 14. TAKTIK & DRAG DROP
// ==========================================
function renderTaktik() {
    const field = el("futsalField");

    if (!field) return;

    field.querySelectorAll(".player-marker").forEach(item => item.remove());

    const fKita = el("formasiKita")?.value || "1-2-1";
    const fLawan = el("formasiLawan")?.value || "2-2";

    function createMarker(data, colorClass) {
        data.forEach(p => {
            const marker = document.createElement("div");
            marker.className = "player-marker " + colorClass;
            marker.style.top = p.t + "%";
            marker.style.left = p.l + "%";
            marker.innerText = p.n;

            field.appendChild(marker);
            setupDrag(marker, field);
        });
    }

    if (formasiData[fKita]) {
        createMarker(formasiData[fKita], "marker-red");
    }

    if (formasiData[fLawan + "-lawan"]) {
        createMarker(formasiData[fLawan + "-lawan"], "marker-blue");
    }

    const bola = el("bola");

    if (bola) {
        setupDrag(bola, field);
    }
}

function setupDrag(elmnt, container) {
    if (!elmnt || !container || elmnt.dataset.dragReady === "1") return;

    elmnt.dataset.dragReady = "1";

    let isDragging = false;
    let containerRect;

    function onStart(e) {
        e.preventDefault();

        isDragging = true;
        containerRect = container.getBoundingClientRect();

        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onEnd);
        document.addEventListener("touchmove", onMove, { passive: false });
        document.addEventListener("touchend", onEnd);
    }

    function onMove(e) {
        if (!isDragging) return;

        e.preventDefault();

        const touch = e.touches && e.touches[0];
        const clientX = touch ? touch.clientX : e.clientX;
        const clientY = touch ? touch.clientY : e.clientY;

        const newLeft = Math.max(0, Math.min(clientX - containerRect.left, containerRect.width));
        const newTop = Math.max(0, Math.min(clientY - containerRect.top, containerRect.height));

        elmnt.style.left = newLeft + "px";
        elmnt.style.top = newTop + "px";
    }

    function onEnd() {
        isDragging = false;

        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onEnd);
        document.removeEventListener("touchmove", onMove);
        document.removeEventListener("touchend", onEnd);
    }

    elmnt.addEventListener("mousedown", onStart);
    elmnt.addEventListener("touchstart", onStart, { passive: false });
}

// ==========================================
// 15. VIDEO MODAL
// ==========================================
function bukaVideo(url) {
    if (el("modalVideo")) {
        el("modalVideo").style.display = "flex";
    }

    if (el("frameYoutube")) {
        el("frameYoutube").src = url;
    }
}

function tutupVideo() {
    if (el("modalVideo")) {
        el("modalVideo").style.display = "none";
    }

    if (el("frameYoutube")) {
        el("frameYoutube").src = "";
    }
}

// ==========================================
// 16. LOGIN ENTER KEY
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    if (document.body.classList.contains("login-page")) {
        const passwordInput = el("password");

        if (passwordInput) {
            passwordInput.addEventListener("keydown", function(e) {
                if (e.key === "Enter") {
                    loginFirebase();
                }
            });
        }
    }
});
