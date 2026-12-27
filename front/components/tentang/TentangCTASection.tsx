import Link from "next/link";
import home from "../community/home/home.module.css";
import s from "./tentang.module.css";

export default function TentangCTASection() {
  return (
    <section id="gabung" className={home.partnerSec} aria-labelledby="gabung-heading">
      <div className={`${home.wrap} ${s.split}`}>
        <h2 id="gabung-heading" className={`${home.h2Ed} ${home.collabH2}`}>
          Siap mencoba <span className={home.collabH2Muted}>panggung pertamamu?</span>
        </h2>
        <div>
          <div className={s.actions}>
            <Link className={`${home.btn} ${home.btnGold}`} href="/registration">Gabung Membership</Link>
            <Link className={`${home.btn} ${home.btnGlass}`} href="/kolaborasi">Ajukan Kolaborasi</Link>
          </div>
          <a className={s.contact} href="https://wa.me/6287823239575" target="_blank" rel="noopener noreferrer">
            Tanya tim lewat WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
