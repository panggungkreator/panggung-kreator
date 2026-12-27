import s from "../tentang/tentang.module.css";

const values = [
  ["Pertumbuhan", "Mencoba lagi dengan satu hal yang ingin diperbaiki."],
  ["Kepercayaan diri", "Berani menyampaikan pendapat dengan cara sendiri."],
  ["Kreativitas", "Mencoba sudut pandang baru untuk cerita yang sudah akrab."],
  ["Kolaborasi", "Bergantian menjadi pembicara, pendengar, dan rekan berkarya."],
  ["Dampak", "Membagikan apa yang kita pelajari kepada orang lain."],
];

export default function ValuesSection() {
  return (
    <section className={s.mist} aria-labelledby="nilai-heading">
      <div className={s.container}>
        <h2 id="nilai-heading">Nilai yang <span>kami pegang.</span></h2>
        <dl className={s.values}>
          {values.map(([title, text]) => (
            <div key={title}><dt>{title}</dt><dd>{text}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}
