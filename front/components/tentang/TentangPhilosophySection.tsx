import s from "./tentang.module.css";

export default function TentangPhilosophySection() {
  return (
    <section className={s.gold} aria-labelledby="makna-heading">
      <div className={s.container}>
        <h2 id="makna-heading">One Stage, One Progress.</h2>
        <p>Bagi kami, setiap kesempatan tampil adalah satu langkah maju.</p>
        <div className={s.meaning}>
          <div>
            <h3>Panggung</h3>
            <p>Tempat kamu berani menyuarakan ide, meski pendengarnya baru beberapa teman di satu meja.</p>
          </div>
          <div>
            <h3>Kreator</h3>
            <p>Orang yang mengolah pengalaman menjadi karya dan membagikannya agar orang lain ikut belajar.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
