import type { Insight } from "@/lib/insights";

export interface Topic {
  id: string;
  title: string;
  teaser: string;
  lead: string;
  /** The reflection card, in the same format as the contextual notes in the shop. */
  insight: Insight;
}

/**
 * Six short topics that follow the shopping flow: deciding, discounts, social pressure,
 * installments, paylater, small habits. Each one is a reflection, not a calculator.
 */
export const topics: Topic[] = [
  {
    id: "impulsif",
    title: "Belanja impulsif",
    teaser: "Kenapa jempol lebih cepat dari pikiran, dan cara memberi jeda.",
    lead: "Belanja impulsif terjadi saat keputusan diambil oleh perasaan sesaat, bukan rencana. Di marketplace, jarak antara “pengen” dan “dibayar” hanya beberapa ketukan.",
    insight: {
      id: "edu-impulsif",
      situasi: "Kamu membuka marketplace tanpa niat membeli, lalu sepuluh menit kemudian ada tiga barang di keranjang.",
      pertanyaan: [
        { q: "Apakah barang-barang ini ada di rencanamu sebelum membuka aplikasi?", options: ["Ada", "Tidak ada"] },
        { q: "Kalau menunggu tiga hari, kamu masih mau membelinya?", options: ["Masih", "Belum tentu"] },
      ],
      penjelasan: "Rasa ingin memiliki paling kuat di menit-menit pertama, lalu menurun. Jeda waktu membantu memisahkan keinginan sesaat dari kebutuhan yang bertahan.",
      pelajaran: "Simpan dulu di keranjang atau wishlist. Putuskan setelah jeda.",
    },
  },
  {
    id: "fomo",
    title: "Diskon, flash sale, dan FOMO",
    teaser: "Timer yang mulai lagi dari awal itu bukan kebetulan.",
    lead: "FOMO (fear of missing out) adalah takut ketinggalan. Harga coret, stok “tinggal sedikit”, dan hitung mundur dirancang untuk mempercepat keputusan.",
    insight: {
      id: "edu-fomo",
      situasi: "Ada barang diskon 40% dengan hitung mundur 59 detik.",
      pertanyaan: [
        { q: "Sebelum melihat promo ini, kamu sedang mencari barang tersebut?", options: ["Ya", "Tidak"] },
        { q: "Kamu tertarik karena produknya atau karena diskonnya?", options: ["Produknya", "Diskonnya"] },
      ],
      penjelasan: "Diskon tidak membuat barang gratis. Yang kamu hemat hanya selisihnya, sementara totalnya tetap keluar dari budget. Event belanja juga datang hampir setiap bulan.",
      pelajaran: "Hemat 40% dari barang yang tidak dibutuhkan tetap berarti mengeluarkan 60%.",
    },
  },
  {
    id: "media-sosial",
    title: "Gengsi dan media sosial",
    teaser: "Yang kamu lihat di timeline adalah highlight. Tagihannya tidak ikut di-posting.",
    lead: "Media sosial menampilkan potongan terbaik hidup orang lain. Cicilan, utang, dan akhir bulan yang sepi jarang ikut diunggah.",
    insight: {
      id: "edu-gengsi",
      situasi: "Teman-temanmu memakai sneakers yang sama, dan kamu mulai merasa ketinggalan.",
      pertanyaan: [
        { q: "Kamu ingin barangnya, atau ingin terlihat memilikinya?", options: ["Barangnya", "Terlihat punya"] },
        { q: "Apakah sepatu yang kamu punya sekarang masih layak dipakai?", options: ["Sudah tidak layak", "Masih layak"] },
      ],
      penjelasan: "Gaya hidup orang lain bukan patokan kemampuan keuanganmu. Barang yang dibeli untuk dilihat orang biasanya cepat terasa biasa lagi.",
      pelajaran: "Belanja untuk kebutuhanmu sendiri, bukan untuk penilaian orang lain.",
    },
  },
  {
    id: "cicilan",
    title: "Cicilan dan bunga",
    teaser: "Cicilan 0% tetap mengikat bulan depan. Cicilan berbunga membuat harga naik.",
    lead: "Cicilan membagi harga menjadi beberapa bulan. Tanpa bunga pun, sebagian budget bulan berikutnya sudah punya tujuan. Dengan bunga, barang yang sama jadi lebih mahal.",
    insight: {
      id: "edu-cicilan",
      situasi: "Barang Rp3.000.000 bisa dicicil 3 bulan, Rp1.000.000 per bulan.",
      pertanyaan: [
        { q: "Kamu sudah menghitung total yang dibayar, bukan hanya angka per bulan?", options: ["Sudah", "Belum"] },
        { q: "Kalau bulan depan ada kebutuhan mendadak, cicilan ini masih aman?", options: ["Masih aman", "Tidak yakin"] },
      ],
      penjelasan: "Angka per bulan terasa ringan karena kecil. Padahal yang penting adalah total pembayaran dan berapa lama budget-mu terikat.",
      pelajaran: "Lihat total pembayaran dan lama cicilan, bukan hanya angka per bulan.",
    },
  },
  {
    id: "paylater",
    title: "Paylater",
    teaser: "Bayar nanti tetap bayar. Hitung totalnya sebelum menekan tombol.",
    lead: "Paylater adalah utang jangka pendek. Hari ini terasa gratis, tapi tagihannya datang bulan depan, kadang dengan biaya, dan dengan denda kalau telat.",
    insight: {
      id: "edu-paylater",
      situasi: "Saat checkout, ada tombol “Bayar bulan depan, Rp0 hari ini”.",
      pertanyaan: [
        { q: "Bulan depan, uang untuk membayar tagihan ini sudah ada?", options: ["Sudah ada", "Belum pasti"] },
        { q: "Kamu tahu tanggal jatuh tempo dan biaya kalau telat?", options: ["Tahu", "Belum tahu"] },
      ],
      penjelasan: "Bayar nanti bukan berarti gratis. Kamu hanya menunda kewajiban pembayaran. Keterlambatan bisa menambah biaya dan tercatat di riwayat kredit. Kalau memakai layanan keuangan, pastikan penyelenggaranya terdaftar dan diawasi OJK.",
      pelajaran: "Kalau uangnya belum ada hari ini, pastikan dulu uangnya ada bulan depan.",
    },
  },
  {
    id: "kebiasaan",
    title: "Kebiasaan kecil",
    teaser: "Bukan berhenti jajan. Cukup sadar angkanya.",
    lead: "Pengeluaran kecil yang rutin sering lebih besar dampaknya daripada satu pembelian besar, karena tidak terasa. Menabung di awal bulan, bukan dari sisa, membantu menjaga ruangnya.",
    insight: {
      id: "edu-kebiasaan",
      situasi: "Kamu membeli kopi susu hampir setiap hari.",
      pertanyaan: [
        { q: "Kamu tahu berapa totalnya dalam sebulan?", options: ["Tahu", "Belum pernah hitung"] },
        { q: "Kebiasaan ini sesuai dengan rencana budget-mu?", options: ["Sesuai", "Belum ada rencana"] },
      ],
      penjelasan: "Tidak perlu berhenti total. Mengurangi frekuensi atau menetapkan batas mingguan sudah cukup untuk membuat angkanya terkendali.",
      pelajaran: "Kebiasaan kecil, kalau dikali sebulan, bisa menjadi angka besar.",
    },
  },
];
