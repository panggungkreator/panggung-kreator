import Image from "next/image";
import { ArrowDown } from "lucide-react";
import s from "./tentang.module.css";

export default function TentangHeroSection() {
  return (
    <section className={s.hero} aria-labelledby="tentang-heading">
      <div className={`${s.container} ${s.split}`}>
        <div>
          <h1 id="tentang-heading">
            <span>Kami</span> Panggung{" "}
            <span className={s.signature}>
              Kreator.
              <svg aria-hidden="true" viewBox="0 0 300 26" fill="none">
                <path d="M5 21Q110 -3 294 10Q198 9 122 22" />
              </svg>
            </span>
          </h1>
          <p>
            Kami bertemu di Bandung untuk berlatih bicara di depan umum,
            membuat konten, dan saling membantu menemukan cara bercerita
            yang terasa alami.
          </p>
          <nav aria-label="Tentang Panggung Kreator">
            <a href="#cerita">Cerita kami <ArrowDown size={17} aria-hidden="true" /></a>
            <a href="#tim">Kenali tim <ArrowDown size={17} aria-hidden="true" /></a>
          </nav>
        </div>
        <Image
          className={s.portrait}
          src="/assets/landing-page/gallery-section/networking-session.jpg"
          alt="Anggota Panggung Kreator berfoto bersama setelah sesi komunitas di Bandung"
          width={1200}
          height={900}
          sizes="(max-width: 720px) 100vw, (max-width: 1280px) 51vw, 640px"
          priority
        />
      </div>
    </section>
  );
}
