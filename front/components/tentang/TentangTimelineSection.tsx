import s from "./tentang.module.css";

const chapters = [
  {
    title: "Dari meja kafe ke panggung",
    text: "Setelah Panggung Kreator berdiri, kami mengadakan Open Mic perdana. Cerita yang sebelumnya hanya terdengar di meja kafe kini punya penonton.",
  },
  {
    title: "Belajar memandu acara dan mengisi suara",
    text: "Sebagian anggota ingin menjadi pembawa acara. Yang lain tertarik pada olah suara. Kami pun membuka MC Practice dan Voice Over Challenge.",
  },
  {
    title: "Bercerita di depan kamera",
    text: "Di Content Creator Class, anggota belajar mengolah ide menjadi naskah pendek, merekamnya, lalu menonton hasilnya bersama.",
  },
  {
    title: "Latihan rutin sebagai anggota",
    text: "Kini anggota bisa mengikuti agenda latihan, mencatat kehadiran, dan melihat kembali perkembangan mereka dari satu sesi ke sesi berikutnya.",
  },
  {
    title: "Rencana kami selanjutnya",
    text: "Kami ingin memperluas kesempatan berlatih secara mandiri lewat platform digital dan menyiapkan bootcamp untuk peserta dari berbagai daerah.",
  },
];

export default function TentangTimelineSection() {
  return (
    <section id="perjalanan" aria-labelledby="perjalanan-heading">
      <div className={`${s.container} ${s.journey}`}>
        <h2 id="perjalanan-heading">Perjalanan <span>komunitas.</span></h2>
        <ol>
          {chapters.map(({ title, text }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
