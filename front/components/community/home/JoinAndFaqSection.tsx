"use client";

import React, { useState } from "react";
import styles from "./home.module.css";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Aku masih pemula dan sering gugup. Mulai dari mana?",
    answer:
      "Pilih topik yang paling dekat dengan kebutuhanmu, mulai dari webinar public speaking atau workshop praktik. Di sesi rutin komunitas, banyak anggota memulai dengan menyimak dulu di pertemuan pertama.",
  },
  {
    question: "Apa saja format kegiatan rutin yang ada di sini?",
    answer:
      "Ada sembilan format praktik rutin yang kami jalankan, mulai dari Public Speaking Practice, MC Practice, Content Creator Class, Personal Branding Class, Voice Over Challenge, News Presenter Challenge, Sharing Session, Networking, hingga Open Mic, ditambah webinar dan workshop.",
  },
  {
    question: "Di mana jadwal pertemuan mingguan diumumkan?",
    answer:
      "Jadwal sesi rutin mingguan diumumkan secara eksklusif di Grup WhatsApp Anggota agar suasana pertemuan tetap akrab. Sementara webinar dan workshop terbuka diumumkan langsung di halaman Acara.",
  },
  {
    question: "Bagaimana kalau kampus, kafe, atau brand ingin berkolaborasi?",
    answer:
      "Kami terbuka untuk aktivasi kafe, workshop kampus, media partner, hingga kebutuhan performer, MC, dan pembicara lewat halaman Kolaborasi atau kontak resmi di bagian bawah halaman.",
  },
];

export function JoinAndFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className={`${styles.faqSec} scroll-mt-24`}
    >
      <div className={`${styles.wrap} ${styles.faqGrid}`}>
        <div>
          <h2 id="faq-heading" className={styles.h2Ed}>
            Baru pertama kali?
            <br />
            <span className={styles.mutedTone}>Mulai dari sini.</span>
          </h2>
          <p className={styles.pLead}>
            Kamu bisa ikut satu webinar atau workshop lebih dulu sebelum
            memutuskan bergabung sebagai anggota.
          </p>

          <div className={styles.faqDoodle} aria-hidden="true">
            <svg viewBox="0 0 240 100" fill="none" className="w-full h-auto">
              <g
                stroke="#0E0E10"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d="M12 80 C 76 76, 164 77, 228 81"
                  strokeWidth="1.5"
                  strokeOpacity="0.3"
                />
                <path
                  d="M28 54 L80 48 L85 77 L33 81 Z"
                  fill="#FFFFFF"
                  strokeWidth="1.9"
                />
                <path
                  d="M80 48 L130 53 L127 79 L85 77 Z"
                  fill="#FEF7D6"
                  strokeWidth="1.9"
                />
                <path
                  d="M42 60 L71 57 M43 68 L68 65"
                  strokeWidth="1.4"
                  strokeOpacity="0.65"
                />
                <path
                  d="M93 58 L118 60 M92 66 L112 68"
                  strokeWidth="1.4"
                  strokeOpacity="0.65"
                />
                <path
                  d="M154 55 L178 55 L175 79 L157 79 Z"
                  fill="#FFFFFF"
                  strokeWidth="1.9"
                />
                <path
                  d="M178 60 C 187 60, 187 71, 177 71"
                  strokeWidth="1.7"
                />
                <path
                  d="M163 47 C 160 40, 167 36, 164 29"
                  stroke="#E8C025"
                  strokeWidth="2.2"
                />
                <path
                  d="M172 45 C 170 40, 175 36, 173 31"
                  stroke="#E8C025"
                  strokeWidth="2"
                />
                <path
                  d="M70 28 C 84 17, 106 17, 122 27"
                  stroke="#E8C025"
                  strokeWidth="2.4"
                />
              </g>
            </svg>
          </div>
        </div>

        <div className={styles.faqList}>
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `home-faq-answer-${idx}`;
            const triggerId = `home-faq-question-${idx}`;

            return (
              <div
                key={item.question}
                className={`${styles.faqItem} ${
                  isOpen ? styles.faqItemOpen : ""
                }`}
              >
                <h3 className="m-0">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className={styles.faqBtn}
                  >
                    <span>{item.question}</span>
                    <span className={styles.faqSign} aria-hidden="true">
                      +
                    </span>
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  aria-hidden={!isOpen}
                  className={styles.faqPanel}
                >
                  <div className={styles.faqInner}>
                    <p>{item.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
