import s from "./tentang.module.css";

export default function TentangHistorySection() {
  return (
    <section id="cerita" aria-labelledby="cerita-heading">
      <div className={`${s.container} ${s.history}`}>
        <h2 id="cerita-heading">Berawal dari enam&nbsp;orang <span>di sebuah kafe.</span></h2>
        <p>
          Kami berenam sama-sama gugup kalau harus bicara di depan umum.
          Untuk mulai berlatih, kami cukup duduk mengelilingi satu meja.
        </p>
        <p>
          Di sebuah kafe di Bandung, kami rutin bertemu dan bergantian bercerita.
          Saat satu orang bicara, lima lainnya menyimak.
        </p>
        <p>
          Lama-kelamaan, pelajar, mahasiswa, pekerja kantoran, kreator konten,
          dan calon MC ikut bergabung. Dari kebiasaan sederhana itulah
          Panggung Kreator lahir.
        </p>
      </div>
    </section>
  );
}
