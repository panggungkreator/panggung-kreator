import { SectionRail } from "@/components/layout/section-rail";

export function HeroSection() {
  return (
    <section id="hero" className="hero" aria-labelledby="hero-title">
      <h1 className="hero-title" id="hero-title">
        <span>Albana</span>{" "}<span className="hero-emphasis">Speech</span>{" "}<span>Academy</span>
      </h1>
      <div className="hero-details">
        <p>
          Saat tim menunggu usulanmu, bagaimana kamu memulai? Di kelas public speaking ini,
          kamu berlatih membuka presentasi, menjelaskan pilihan, dan menjawab pertanyaan di depan orang lain.
        </p>
        <div className="hero-actions">
          <a className="button-primary" href="#program-pilihan">Cek Program</a>
          <a className="button-secondary" href="#cara-ngajar">Pelajari Metode</a>
        </div>
      </div>
      <SectionRail />
      <a href="#alan" className="hero-scroll">
        <svg aria-hidden="true" width="20" height="26" viewBox="0 0 20 26" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="2" y="1" width="16" height="23" rx="8" /><path d="M10 5v6" />
        </svg>
        Gulir
      </a>
    </section>
  );
}
