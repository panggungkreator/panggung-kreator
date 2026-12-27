import s from "./agenda.module.css";

export default function AcaraLoading() {
  return (
    <div className={s.page} aria-busy="true" aria-label="Memuat agenda acara">
      <div className={s.wrap}>
        <div className={s.skeleton} aria-hidden="true">
          <div />
          <div />
          <div />
        </div>
      </div>
    </div>
  );
}
