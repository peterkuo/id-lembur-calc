'use strict';

// (A)-class Indonesia-specific app: UI supports Indonesian (id) + English (en).
// Unsupported primary browser languages fall back to English per webapp-kit/languages.md.
const messages = {
  "en": {
    "name": "English",
    "appTitle": "ID Lembur Overtime (1/173)",
    "regionBadge": "ID Only",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help & Rules",
    "close": "Close",
    "share": "Share",
    "shareCopied": "Link copied.",
    "shareFailed": "Unable to share or copy the link.",
    "heroLabel": "Estimated overtime pay",
    "hoursUnit": "h",
    "pointsApprox": "{pts}× hourly base ({hrs} h)",
    "hourlyBaseLabel": "1/173 hourly base",
    "wageShareLabel": "+{pct}% of monthly wage",
    "statusWorkday": "Workday · 1.5× / 2×",
    "statusHoliday": "Rest / Holiday · 2×–4×",
    "statusShortest": "Shortest-day holiday · 2×–4×",
    "statusOverCap": "Exceeds {cap}h daily cap",
    "scheduleLabel": "Company workweek schedule",
    "sched5day": "5 Days / wk (8h/day · 40h)",
    "sched6day": "6 Days / wk (7h/day · 40h)",
    "dayTypeLabel": "Overtime day type",
    "dayWorkday": "Workday",
    "dayWorkdaySub": "1.5× · 2×",
    "dayHoliday": "Rest / Holiday",
    "dayHolidaySub": "2× · 3× · 4×",
    "dayShortest": "Shortest Day",
    "dayShortestSub": "6-day (5h)",
    "wageLabel": "Monthly wage (IDR)",
    "basisNote100": "Basis: 100% Fixed Wage (Pokok + Tunj. Tetap)",
    "basisNote75": "Basis: 75% Rule (includes non-fixed allowances)",
    "hoursLabel": "Overtime duration",
    "chartTitle": "Hourly Multiplier Breakdown",
    "tierHourLabel": "Hr {range}",
    "tierUnit": "h",
    "copySummary": "Copy summary",
    "reset": "Reset",
    "copied": "Overtime summary copied.",
    "copyFailed": "Copy failed. Please select and copy from screen.",
    "resetDone": "Inputs reset.",
    "undo": "Undo",
    "disclaimerShort": "Local estimate only (Indonesia PP No. 35/2021, 1/173 rule). Not official legal or payroll advice.",
    "basisHeading": "Wage Calculation Basis (Pasal 32)",
    "basisBtn100": "100% Fixed Wage (Pokok + Tunjangan Tetap)",
    "basisBtn75": "75% Combined Rule (Fixed < 75% of Total Wage)",
    "basisRuleNote": "Under PP No. 35/2021 Pasal 32, if non-fixed allowances are part of pay and fixed pay is below 75% of total pay, the overtime base is 75% of total monthly wage.",
    "regionHeading": "Applicable Region & Legal Reference (2021–2026)",
    "regionNotice": "Built strictly for Indonesia (ID) statutory overtime under PP No. 35 Tahun 2021 (Pasal 31–34) & UU Cipta Kerja. Hourly base = 1/173 × monthly wage (rounded HALF_UP to nearest integer Rupiah). Statutory overtime cap is 4h/day and 18h/week on workdays; rest/holiday caps follow 5-day (12h), 6-day (11h), or shortest-day (9h) schedules. Last verified through 2026-12-31 (review due 2027-01-01). Local estimate only — confirm exact payroll with HR or Disnaker.",
    "wageInvalid": "Enter a whole wage between Rp 0 and Rp 500,000,000.",
    "hoursInvalid": "Enter hours between 0 and 24 (up to 2 decimal places).",
    "invalidStatus": "Check input",
    "retractedNote": "Fix the highlighted field to recalculate.",
    "lawReviewBanner": "Review notice: PP 35/2021 parameters were last verified through {date}. Estimates remain open; verify any newer rules before payroll.",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "moreApps": "More apps by TaiOne ↗",
    "moreAppsAria": "More apps by TaiOne (opens in a new tab)",
    "feedback": "Report issue / suggestion / wish",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online.",
    "summaryTemplate": "ID Lembur Overtime (PP 35/2021 · 1/173)\nSchedule: {schedule} · Day: {day}\nWage ({basis}): Rp {wage} · 1/173 base: Rp {base}/h\nOvertime: {hrs} h ({pts}×) = Rp {total}"
  },
  "id": {
    "name": "Bahasa Indonesia",
    "appTitle": "Kalkulator Lembur (1/173)",
    "regionBadge": "Khusus ID",
    "language": "Bahasa",
    "auto": "Otomatis",
    "help": "Panduan & Aturan",
    "close": "Tutup",
    "share": "Bagikan",
    "shareCopied": "Tautan disalin.",
    "shareFailed": "Tidak dapat membagikan atau menyalin tautan.",
    "heroLabel": "Perkiraan upah lembur",
    "hoursUnit": "jam",
    "pointsApprox": "{pts}× upah sejam ({hrs} jam)",
    "hourlyBaseLabel": "Upah sejam (1/173)",
    "wageShareLabel": "+{pct}% dari gaji bulanan",
    "statusWorkday": "Hari Kerja · 1,5× / 2×",
    "statusHoliday": "Libur / Istirahat · 2×–4×",
    "statusShortest": "Libur Hari Terpendek · 2×–4×",
    "statusOverCap": "Melebihi batas {cap} jam/hari",
    "scheduleLabel": "Sistem waktu kerja perusahaan",
    "sched5day": "5 Hari / mgg (8 jam/hari · 40 jam)",
    "sched6day": "6 Hari / mgg (7 jam/hari · 40 jam)",
    "dayTypeLabel": "Jenis hari lembur",
    "dayWorkday": "Hari Kerja",
    "dayWorkdaySub": "1,5× · 2×",
    "dayHoliday": "Istirahat / Libur",
    "dayHolidaySub": "2× · 3× · 4×",
    "dayShortest": "Hari Terpendek",
    "dayShortestSub": "6 hari (5 jam)",
    "wageLabel": "Upah sebulan (Rp)",
    "basisNote100": "Dasar: 100% Upah Tetap (Pokok + Tunj. Tetap)",
    "basisNote75": "Dasar: Aturan 75% (ada tunjangan tidak tetap)",
    "hoursLabel": "Durasi lembur",
    "chartTitle": "Rincian Pengali Per Jam",
    "tierHourLabel": "Jam {range}",
    "tierUnit": "jam",
    "copySummary": "Salin ringkasan",
    "reset": "Reset",
    "copied": "Ringkasan lembur disalin.",
    "copyFailed": "Gagal menyalin. Silakan pilih dan salin dari layar.",
    "resetDone": "Input dikembalikan ke awal.",
    "undo": "Urungkan",
    "disclaimerShort": "Hanya perkiraan lokal (PP No. 35/2021, rumus 1/173). Bukan nasihat hukum atau penggajian resmi.",
    "basisHeading": "Dasar Upah Lembur (Pasal 32)",
    "basisBtn100": "100% Upah Tetap (Gaji Pokok + Tunjangan Tetap)",
    "basisBtn75": "Aturan 75% (Upah Tetap < 75% Total Upah)",
    "basisRuleNote": "Sesuai PP No. 35/2021 Pasal 32, jika terdapat tunjangan tidak tetap dan upah tetap kurang dari 75% total upah, dasar lembur adalah 75% dari total upah sebulan.",
    "regionHeading": "Wilayah Berlaku & Dasar Hukum (2021–2026)",
    "regionNotice": "Khusus perhitungan lembur resmi Indonesia (ID) sesuai PP No. 35 Tahun 2021 (Pasal 31–34) & UU Cipta Kerja. Upah sejam = 1/173 × upah sebulan (dibulatkan HALF_UP ke rupiah penuh). Batas lembur hari kerja maks. 4 jam/hari dan 18 jam/minggu; libur resmi mengikuti pola 5 hari (12 jam), 6 hari (11 jam), atau hari kerja terpendek (9 jam). Terakhir diverifikasi hingga 2026-12-31 (jadwal tinjau ulang 2027-01-01). Perkiraan lokal saja — pastikan nominal final dengan HRD atau Disnaker.",
    "wageInvalid": "Masukkan upah bulat antara Rp 0 hingga Rp 500.000.000.",
    "hoursInvalid": "Masukkan jam antara 0 hingga 24 (maks. 2 desimal).",
    "invalidStatus": "Periksa input",
    "retractedNote": "Perbaiki kolom yang ditandai untuk menghitung ulang.",
    "lawReviewBanner": "Pemberitahuan tinjauan: parameter PP 35/2021 terakhir diverifikasi hingga {date}. Perhitungan tetap aktif; cek aturan terbaru sebelum penggajian.",
    "pastTitle": "Riwayat versi",
    "pastCurrent": "Versi saat ini",
    "pastHint": "Buka versi tetap di tab baru dengan pengaturan terpisah, atau unduh file HTML-nya. Aplikasi saat ini tidak berubah.",
    "openPast": "Buka",
    "savePast": "Unduh",
    "pastAll": "Tampilkan semua versi",
    "pastLoading": "Memuat…",
    "pastEmpty": "Belum ada versi sebelumnya.",
    "pastUnavailable": "Hubungkan ke internet dan buka kembali riwayat versi untuk mencoba lagi.",
    "installApple": "Di Safari, ketuk Bagikan → Tambah ke Layar Utama → Tambah.",
    "installAndroid": "Di Chrome, buka menu ⋮ lalu pilih Instal aplikasi atau Tambahkan ke Layar utama. Ikuti petunjuknya.",
    "download": "Unduh HTML luring",
    "browserUpdates": "Browser memeriksa pembaruan setiap kali Anda membuka halaman ini.",
    "updates": "Untuk memperbarui aplikasi terpasang ini, pilih “Periksa pembaruan dan pasang”. Versi baru berlaku saat Anda membukanya lagi.",
    "downloadHelp": "Simpan versi saat ini sebagai file HTML luring. Tindakan ini tidak memperbarui aplikasi terpasang. Unduh lagi untuk versi yang lebih baru.",
    "fixedVersion": "File HTML tidak pernah memperbarui dirinya sendiri, meski daring. Unduh lagi untuk versi lebih baru.",
    "author": "TaiOne terdengar seperti Taiwan. Jika alat kecil ini memudahkan hari Anda, semoga Taiwan terasa lebih dekat di hati Anda.",
    "moreApps": "Aplikasi lainnya dari TaiOne ↗",
    "moreAppsAria": "Aplikasi lainnya dari TaiOne (buka di tab baru)",
    "feedback": "Laporkan masalah / saran / permintaan",
    "checkUpdate": "Periksa pembaruan dan pasang",
    "checking": "Memeriksa…",
    "latest": "Sudah versi terbaru.",
    "updated": "Pembaruan disimpan dan akan diterapkan saat aplikasi dibuka kembali.",
    "updateFailed": "Pembaruan gagal. Coba lagi saat terhubung internet.",
    "summaryTemplate": "Kalkulator Lembur ID (PP 35/2021 · 1/173)\nJadwal: {schedule} · Hari: {day}\nUpah ({basis}): Rp {wage} · 1/173: Rp {base}/jam\nLembur: {hrs} jam ({pts}×) = Rp {total}"
  }
};

function matchLanguage(tag) {
  if (!tag) return;
  const [base] = String(tag).toLowerCase().replaceAll('_', '-').split('-');
  if (Object.hasOwn(messages, base)) return base;
}

function detectLanguage(preferences, language) {
  const primary = preferences?.[0] || language;
  return matchLanguage(primary) || 'en';
}


/* taione-share-result-i18n */
;(function(){
  var _sr = {"en":{"shareResult":"Share Result","shareCopied":"Result & link copied"},"zh-TW":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-HK":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-CN":{"shareResult":"分享结果","shareCopied":"已复制试算结果与链接"},"ja":{"shareResult":"結果を共有","shareCopied":"試算結果とリンクをコピーしました"},"ko":{"shareResult":"결과 공유","shareCopied":"계산 결과와 링크를 복사했습니다"},"de":{"shareResult":"Ergebnis teilen","shareCopied":"Ergebnis & Link kopiert"},"fr":{"shareResult":"Partager le résultat","shareCopied":"Résultat et lien copiés"},"es":{"shareResult":"Compartir resultado","shareCopied":"Resultado y enlace copiados"},"pt":{"shareResult":"Compartilhar resultado","shareCopied":"Resultado e link copiados"},"it":{"shareResult":"Condividi risultato","shareCopied":"Risultato e link copiati"},"nl":{"shareResult":"Resultaat delen","shareCopied":"Resultaat en link gekopieerd"},"sv":{"shareResult":"Dela resultat","shareCopied":"Resultat och länk kopierade"},"da":{"shareResult":"Del resultat","shareCopied":"Resultat og link kopieret"},"nb":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"no":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"pl":{"shareResult":"Udostępnij wynik","shareCopied":"Skopiowano wynik i link"},"ar":{"shareResult":"مشاركة النتيجة","shareCopied":"تم نسخ النتيجة والرابط"},"hi":{"shareResult":"परिणाम साझा करें","shareCopied":"परिणाम और लिंक कॉपी किए गए"},"id":{"shareResult":"Bagikan Hasil","shareCopied":"Hasil & tautan disalin"},"ms":{"shareResult":"Kongsi Hasil","shareCopied":"Hasil & pautan disalin"},"th":{"shareResult":"แชร์ผลลัพธ์","shareCopied":"คัดลอกผลลัพธ์และลิงก์แล้ว"},"vi":{"shareResult":"Chia sẻ kết quả","shareCopied":"Đã sao chép kết quả và liên kết"},"fil":{"shareResult":"Ibahagi ang Resulta","shareCopied":"Nakopya ang resulta at link"},"ru":{"shareResult":"Поделиться","shareCopied":"Результат и ссылка скопированы"},"tr":{"shareResult":"Sonucu Paylaş","shareCopied":"Sonuç ve bağlantı kopyalandı"},"bn":{"shareResult":"ফলাফল শেয়ার করুন","shareCopied":"ফলাফল ও লিঙ্ক কপি হয়েছে"}};
  if (typeof messages === 'object' && messages) {
    for (var _k in messages) {
      if (!Object.prototype.hasOwnProperty.call(messages, _k)) continue;
      var _t = _sr[_k] || _sr[_k.split('-')[0]] || _sr.en;
      var _o = messages[_k];
      if (!_o || typeof _o !== 'object') continue;
      var _add = {};
      if (!_o.shareResult) _add.shareResult = _t.shareResult;
      if (!_o.shareCopied) _add.shareCopied = _t.shareCopied;
      if (Object.keys(_add).length) {
        if (Object.isExtensible(_o)) Object.assign(_o, _add);
        else if (Object.isExtensible(messages)) messages[_k] = Object.freeze(Object.assign({}, _o, _add));
      }
    }
  }
})();
if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };
