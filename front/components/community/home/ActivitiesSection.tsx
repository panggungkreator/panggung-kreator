import Image from "next/image";
import styles from "./home.module.css";

interface ProgramItem {
  title: string;
  category: string;
  file: string;
  description: string;
}

const PROGRAMS: ProgramItem[] = [
  {
    title: "Public Speaking Practice",
    category: "Public Speaking",
    file: "public-speaking.jpg",
    description:
      "Latihan vokal, artikulasi, bahasa tubuh, dan struktur presentasi langsung di kelas praktik.",
  },
  {
    title: "Content Creator Class",
    category: "Content & Branding",
    file: "content-creator.JPG",
    description:
      "Menyusun ide konten, berbicara luwes di depan kamera, hingga memproduksi video secara konsisten.",
  },
  {
    title: "Personal Branding Class",
    category: "Content & Branding",
    file: "personal-branding.jpg",
    description:
      "Memetakan keunikan diri, menata citra profesional, dan menyiapkan portofolio digital.",
  },
  {
    title: "MC Practice",
    category: "Public Speaking",
    file: "mc-practice.jpg",
    description:
      "Pelatihan memandu acara formal maupun santai, mencairkan suasana, dan mengelola audiens.",
  },
  {
    title: "Open Mic",
    category: "Public Speaking",
    file: "open-mic.jpg",
    description:
      "Salah satu sesi mingguan untuk melatih mental, improvisasi, dan ketenangan di depan publik.",
  },
  {
    title: "Voice Over Challenge",
    category: "Olah Suara",
    file: "voice-over.jpg",
    description:
      "Tantangan mengisi suara naskah iklan dan narasi untuk melatih intonasi serta karakter vokal.",
  },
  {
    title: "News Presenter Challenge",
    category: "Olah Suara",
    file: "news-presenter.JPG",
    description:
      "Simulasi membawakan berita dan siaran terstruktur untuk melatih tempo serta fokus kamera.",
  },
  {
    title: "Sharing Session",
    category: "Relasi & Sharing",
    file: "sharing-session.jpg",
    description:
      "Diskusi berbasis pengalaman nyata seputar rasa percaya diri, karier, dan pertumbuhan diri.",
  },
  {
    title: "Networking Session",
    category: "Relasi & Sharing",
    file: "networking.jpg",
    description:
      "Ruang memperluas relasi lintas profesi antar pelajar, mahasiswa, kreator, MC, dan pekerja kreatif.",
  },
];

export function ActivitiesSection() {
  return (
    <section
      id="program"
      aria-labelledby="activities-heading"
      className={`${styles.secPrograms} scroll-mt-24`}
    >
      <div className={styles.wrap}>
        <div className={styles.headRow}>
          <div>
            <h2 id="activities-heading" className={styles.h2Ed}>
              Sembilan format latihan,
              <br />
              <span className={styles.mutedTone}>
                bukan cuma satu panggung.
              </span>
            </h2>
          </div>
          <p className={styles.pLead} style={{ marginTop: 0 }}>
            Open Mic hanyalah satu dari sembilan format praktik rutin yang kami
            jalankan untuk melatih tiga pilar keterampilan secara seimbang.
          </p>
        </div>

        <div className={styles.progGrid}>
          {PROGRAMS.map((item) => (
            <figure key={item.file} className={styles.progItem}>
              <div className={styles.progPhoto}>
                <Image
                  src={`/assets/landing-page/${item.file}`}
                  alt={`Suasana ${item.title} di Panggung Kreator`}
                  fill
                  sizes="(max-width: 720px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              </div>
              <figcaption className={styles.progMeta}>
                <div className={styles.progHead}>
                  <h3 className={styles.progTitle}>{item.title}</h3>
                  <span className={styles.progCat}>{item.category}</span>
                </div>
                <p className={styles.progDesc}>{item.description}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
