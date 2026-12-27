import s from "./tentang.module.css";

const team = ["Riandi", "Restu", "Ahmad", "Edo", "Rijal", "Rahma", "Bagas", "Adel", "Tito", "Awi"];

export default function TentangTeamSection() {
  return (
    <section id="tim" className={s.team} aria-labelledby="tim-heading">
      <div className={s.container}>
        <h2 id="tim-heading">Di balik <span>Panggung Kreator.</span></h2>
        <figure>
          <blockquote>“Panggung Kreator bukan tentang siapa yang paling pintar berbicara di depan publik, tapi tentang siapa yang paling berani memulai langkah pertamanya dan konsisten berprogres.”</blockquote>
          <figcaption><strong>Aldi</strong> Pendiri &amp; Ketua</figcaption>
        </figure>
        <h3>Tim inti</h3>
        <ul>{team.map(name => <li key={name}>{name}</li>)}</ul>
      </div>
    </section>
  );
}
