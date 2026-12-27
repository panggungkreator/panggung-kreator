export const KOLABORASI_ANCHORS = {
  partnerPaths: "bentuk-kerja-sama",
} as const;

export const KOLABORASI_HERO = {
  titleMain: "Kenali ekosistem",
  titleMuted: "Panggung Kreator.",
  lead: "Jajaki program dan bentuk kemitraan komunitas kami di Bandung.",
  ctaLabel: "Lihat bentuk kerja sama",
  ctaHref: `#${KOLABORASI_ANCHORS.partnerPaths}`,
  photo: {
    src: "/assets/landing-page/sharing-session.jpg",
    alt: "Peserta duduk melingkar menyimak dua fasilitator Panggung Kreator di Bandung",
    caption: "Sharing Session Panggung Kreator",
    width: 1200,
    height: 750,
  },
} as const;

export const KOLABORASI_WHATSAPP_HREF = "https://wa.me/6287823239575";

export const partnerPaths = [
  {
    id: "mitra-venue",
    title: "Kafe & Coffee Shop",
    headline: "Buka panggung di tempatmu.",
    intro: "Jadikan kafemu ruang untuk kegiatan komunitas, dari open mic sampai sesi berbagi.",
    photo: {
      src: "/assets/landing-page/open-mic.jpg",
      alt: "Seorang peserta berbicara di depan audiens yang duduk menghadap panggung",
      caption: "Dokumentasi Open Mic",
      width: 1200,
      height: 750,
    },
    format: "Diskon anggota, penempatan identitas mitra di venue, atau menjadi tuan rumah acara bersama.",
    brief: "Ceritakan kapasitas ruang, peralatan suara yang tersedia, dan jam yang cocok untuk pengunjungmu.",
  },
  {
    id: "mitra-institusi",
    title: "Kampus & Institusi",
    headline: "Beri peserta waktu untuk praktik.",
    intro: "Rancang workshop, seminar, atau pelatihan praktik sesuai kebutuhan mahasiswa dan institusi.",
    photo: {
      src: "/assets/landing-page/public-speaking.jpg",
      alt: "Seorang peserta berdiri di samping layar saat berlatih presentasi",
      caption: "Dokumentasi Public Speaking Practice",
      width: 1080,
      height: 675,
    },
    format: "Kuliah tamu, workshop bersama, atau kesempatan praktik sebagai MC dan host acara kampus.",
    brief: "Bagikan latar belakang peserta, keterampilan yang ingin dilatih, dan durasi sesi.",
  },
  {
    id: "mitra-brand",
    title: "Brand & UMKM",
    headline: "Ceritakan produk lewat karya peserta.",
    intro: "Dukung program komunitas atau kembangkan kampanye bersama kreator yang relevan dengan produkmu.",
    photo: {
      src: "/assets/landing-page/content-creator.JPG",
      alt: "Seorang peserta berlatih berbicara di depan kamera ponsel pada tripod",
      caption: "Dokumentasi Content Creator Class",
      width: 1200,
      height: 750,
    },
    format: "Penempatan produk, kolaborasi konten, atau program brand ambassador yang disepakati bersama.",
    brief: "Sertakan produk atau tema, audiens yang ingin dijangkau, serta kebutuhan dokumentasi.",
  },
  {
    id: "mitra-media-event",
    title: "Media Partner & EO",
    headline: "Buat acara dan liputan bersama.",
    intro: "Rancang liputan, promosi silang, atau acara bersama dengan dukungan Performer sesuai kebutuhan.",
    photo: {
      src: "/assets/landing-page/mc-practice.jpg",
      alt: "Peserta memegang mikrofon di depan audiens dalam sesi latihan MC",
      caption: "Dokumentasi MC Practice",
      width: 1200,
      height: 750,
    },
    format: "Liputan acara, promosi silang di media sosial, atau produksi acara bersama.",
    brief: "Kirim rundown sementara, profil audiens, dan gambaran suasana acara.",
  },
] as const;
