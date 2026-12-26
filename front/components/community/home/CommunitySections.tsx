import Image from "next/image";
import Link from "next/link";
import styles from "./home.module.css";

interface GalleryItem {
  title: string;
  caption: string;
  src: string;
  alt: string;
  spanClass: string;
  sizes: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    title: "Public Speaking Practice",
    caption: "Latihan terstruktur bersama mentor & peserta",
    src: "/assets/landing-page/gallery-section/public-speaking-practice.jpg",
    alt: "Public Speaking Practice di Panggung Kreator Bandung",
    spanClass: styles.g1,
    sizes: "(max-width: 720px) 100vw, 58vw",
  },
  {
    title: "Open Mic Night",
    caption: "Sesi panggung mingguan",
    src: "/assets/landing-page/gallery-section/openmicnight.jpg",
    alt: "Suasana Open Mic Night Panggung Kreator",
    spanClass: styles.g2,
    sizes: "(max-width: 720px) 100vw, 42vw",
  },
  {
    title: "Voice Over Challenge",
    caption: "Diskusi & olah vokal",
    src: "/assets/landing-page/voice-over.jpg",
    alt: "Voice Over Challenge Panggung Kreator",
    spanClass: styles.g3,
    sizes: "(max-width: 720px) 100vw, 42vw",
  },
  {
    title: "Networking Session",
    caption: "Pertemuan lintas latar belakang di Bandung",
    src: "/assets/landing-page/gallery-section/networking-session.jpg",
    alt: "Networking Session komunitas Panggung Kreator Bandung",
    spanClass: styles.g4,
    sizes: "(max-width: 720px) 100vw, 58vw",
  },
];

export function CommunityGallery() {
  return (
    <section
      id="galeri"
      aria-labelledby="gallery-title"
      className={`${styles.gallerySec} scroll-mt-24`}
    >
      <div className={styles.wrap}>
        <div className={styles.galHead}>
          <h2 id="gallery-title" className={styles.h2Ed}>
            Suasana pertemuan,
            <br />
            <span className={styles.mutedTone}>
              dokumentasi nyata di Bandung.
            </span>
          </h2>
          <Link
            href="/galeri"
            className={`${styles.btn} ${styles.btnOutline}`}
          >
            Lihat semua galeri
          </Link>
        </div>

        <div className={styles.galGrid}>
          {GALLERY_ITEMS.map((item) => (
            <figure
              key={item.src}
              className={`${styles.galFig} ${item.spanClass}`}
            >
              <div className={styles.galImgBox}>
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes={item.sizes}
                />
              </div>
              <figcaption>
                <strong>{item.title}</strong>
                {item.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
