import s from "./tentang.module.css";

const missions = [
  ["Belajar lewat praktik", "Kami membuka ruang latihan rutin untuk pemula dan peserta berpengalaman."],
  ["Melatih kemampuan bicara", "Setiap penampilan memberi anggota bahan evaluasi untuk latihan berikutnya."],
  ["Mendampingi kreator", "Kami membantu anggota membuat konten dan mengenalkan diri melalui karya."],
  ["Saling mendukung", "Setiap peserta mendapat giliran tampil dan kesempatan memberi masukan yang membangun."],
  ["Memperluas jaringan", "Kami mempertemukan anggota dengan rekan berkarya dan mitra profesional."],
];

export default function TentangVisionSection() {
  return (
    <section aria-labelledby="visi-heading">
      <div className={`${s.container} ${s.split} ${s.vision}`}>
        <div>
          <h2 id="visi-heading">Visi kami, <span>misi bersama.</span></h2>
          <p>Kami ingin menjadi komunitas pengembangan diri terdepan yang menggerakkan masyarakat untuk berani berbicara, kreatif berkarya, dan membangun reputasi lewat karya mereka.</p>
        </div>
        <ol className={s.missions} aria-label="Lima misi Panggung Kreator">
          {missions.map(([title, text]) => (
            <li key={title}><h3>{title}</h3><p>{text}</p></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
