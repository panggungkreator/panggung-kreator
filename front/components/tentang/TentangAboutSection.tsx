import Image from "next/image";
import s from "./tentang.module.css";

const pillars = [
  ["public-speaking", "Public Speaking", "Sampaikan gagasan di kelompok kecil, dengarkan masukan teman, lalu coba lagi di panggung berikutnya."],
  ["content-creation", "Content Creation", "Mulai dari satu ide, susun alur cerita, lalu rekam dan tonton hasilnya bersama teman latihan."],
  ["personal-branding", "Personal Branding", "Pilih karya yang paling mewakili dirimu dan ceritakan kontribusimu kepada orang yang baru kamu kenal."],
];

export default function TentangAboutSection() {
  return (
    <section className={s.mist} aria-labelledby="pilar-heading">
      <div className={s.container}>
        <h2 id="pilar-heading">Tiga pilar <span>latihan kami.</span></h2>
        <div className={s.columns}>
          {pillars.map(([id, title, text]) => (
            <article key={id}>
              <Image src={`/assets/community/pillars/${id}.svg`} width={220} height={120} alt="" />
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
