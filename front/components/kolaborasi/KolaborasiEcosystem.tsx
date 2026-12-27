import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import styles from "./kolaborasi.module.css";

const audiences = [
  ["Pelajar & mahasiswa", "Latihan presentasi dan kesempatan tampil sejak dini."],
  ["Pekerja kantoran", "Praktik menyampaikan ide dan membangun profil profesional."],
  ["Kreator pemula", "Latihan bercerita dan membuat konten untuk audiens."],
  ["Calon MC & pembicara", "Simulasi berbicara di depan publik dan memandu acara."],
  ["Profesional & praktisi", "Ruang berbagi pengalaman dan memperluas jaringan."],
  ["Komunitas Bandung", "Pertemuan lintas komunitas di Bandung dan sekitarnya."],
];

const programs = [
  {
    pillar: "Public Speaking",
    items: [
      ["Open Mic", "Panggung terbuka untuk mencoba tampil."],
      ["Public Speaking Practice", "Latihan menyusun dan membawakan presentasi."],
      ["MC Practice", "Simulasi memandu acara formal dan santai."],
    ],
  },
  {
    pillar: "Content Creation",
    items: [
      ["Content Creator Class", "Dari ide hingga praktik di depan kamera."],
      ["Voice Over Challenge", "Latihan intonasi lewat naskah iklan dan narasi."],
      ["News Presenter Challenge", "Simulasi membaca dan membawakan berita."],
    ],
  },
  {
    pillar: "Personal Branding",
    items: [
      ["Personal Branding Class", "Memetakan keunikan dan menyiapkan portofolio."],
      ["Networking Session", "Berkenalan dengan anggota lintas profesi."],
      ["Sharing Session", "Bertukar pengalaman tentang karier dan berkarya."],
    ],
  },
];

const benefits = [
  ["Ekosistem aktif", "Kegiatan komunitas di kafe dan ruang kreatif Bandung."],
  ["Interaksi langsung", "Peserta bisa mencoba, berdiskusi, dan memberi masukan selama kegiatan."],
  ["Format fleksibel", "Dari kemitraan venue dan workshop hingga sponsorship."],
  ["Jangkauan digital", "Rencanakan dokumentasi dan promosi silang sejak awal."],
  ["Jejak kegiatan", "Lihat dokumentasi program dan profil Performer untuk menilai kecocokan."],
];

export function KolaborasiEcosystem() {
  return (
    <>
      <section className={styles.section} aria-labelledby="ekosistem-heading">
        <div className={`${styles.wrap} ${styles.overviewLayout}`}>
          <h2 id="ekosistem-heading" className={styles.h2}>Ruang latihan di Bandung</h2>
          <div>
            <p>Panggung Kreator adalah komunitas pengembangan diri yang membuka ruang praktik public speaking, content creation, dan personal branding di kafe dan ruang kreatif.</p>
            <p>Dari latihan hingga tampil di depan publik, anggota bisa membangun portofolio sebagai MC, pembicara, atau kreator.</p>
          </div>
        </div>
      </section>

      <section className={styles.audienceSection} aria-labelledby="audiens-heading">
        <div className={styles.wrap}>
          <h2 id="audiens-heading" className={styles.h2}>Siapa yang kami jangkau?</h2>
          <dl className={styles.audienceGrid}>
            {audiences.map(([title, description]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={styles.programSection} aria-labelledby="program-kerja-sama-heading">
        <div className={styles.wrap}>
          <div className={styles.programHeader}>
            <h2 id="program-kerja-sama-heading" className={styles.h2}>Program komunitas</h2>
            <Link className={styles.programLink} href="/acara">
              Lihat agenda acara <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className={styles.programGrid}>
            {programs.map(({ pillar, items }) => (
              <article key={pillar} className={styles.programPillar}>
                <h3>{pillar}</h3>
                <ul>
                  {items.map(([title, description]) => (
                    <li key={title}>
                      <strong>{title}</strong>
                      <p>{description}</p>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function KolaborasiBenefits() {
  return (
    <section className={styles.audienceSection} aria-labelledby="manfaat-kemitraan-heading">
      <div className={styles.wrap}>
        <h2 id="manfaat-kemitraan-heading" className={styles.h2}>Mengapa bermitra?</h2>
        <dl className={styles.benefitsGrid}>
          {benefits.map(([title, description]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
