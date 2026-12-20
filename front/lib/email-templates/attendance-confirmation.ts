export type AttendanceEmailCopy = { subject: string; body: string };

export type AttendanceEmailSettings = {
  enabled: boolean;
  copy: AttendanceEmailCopy;
};

export const ATTENDANCE_EMAIL_SUBJECT_LIMIT = 160;
export const ATTENDANCE_EMAIL_BODY_LIMIT = 4000;

export const ATTENDANCE_EMAIL_TEMPLATES = [
  {
    id: "hangat",
    label: "Hangat dan personal",
    copy: {
      subject: "Senang bisa bertemu di {acara}, {nama}",
      body: "Halo {nama},\n\nTerima kasih sudah meluangkan waktu untuk hadir di {acara}. Senang rasanya bisa berbagi ruang dengan orang-orang yang mau belajar dan saling mendukung. Kehadiranmu berarti buat kami.\n\nPresensimu sudah tercatat. Semoga ada satu ide atau obrolan dari acara ini yang ingin kamu bawa pulang dan coba. Sampai ketemu lagi!\n\nSalam hangat,\nTim Panggung Kreator",
    },
  },
  {
    id: "semangat",
    label: "Penyemangat berkarya",
    copy: {
      subject: "Terima kasih sudah mengambil langkah ini, {nama}",
      body: "Halo {nama},\n\nKehadiranmu di {acara} sudah tercatat. Terima kasih sudah datang dan memberi dirimu ruang untuk belajar. Semoga acara ini memberi kamu keberanian untuk mencoba satu hal yang selama ini ingin kamu mulai.\n\nKalau idemu masih berantakan, itu wajar. Pilih satu bagian kecil untuk dikerjakan dulu. Kami senang bisa menemani langkahmu hari ini.\n\nSampai jumpa,\nTim Panggung Kreator",
    },
  },
  {
    id: "ringkas",
    label: "Singkat dan akrab",
    copy: {
      subject: "Kehadiranmu di {acara} sudah tercatat",
      body: "Halo {nama},\n\nTerima kasih sudah hadir di {acara}. Presensimu sudah tercatat. Semoga kamu pulang dengan ide baru atau kenalan yang ingin kamu sapa lagi.\n\nSampai ketemu di acara berikutnya,\nTim Panggung Kreator",
    },
  },
] as const;

export const DEFAULT_ATTENDANCE_EMAIL_SETTINGS: AttendanceEmailSettings = {
  enabled: true,
  copy: ATTENDANCE_EMAIL_TEMPLATES[0].copy,
};

export function isAttendanceEmailCopy(value: unknown): value is AttendanceEmailCopy {
  if (typeof value !== "object" || value === null) return false;
  const { subject, body } = value as Partial<AttendanceEmailCopy>;
  return typeof subject === "string" && subject.trim().length > 0
    && subject.length <= ATTENDANCE_EMAIL_SUBJECT_LIMIT && !/[\r\n]/.test(subject)
    && typeof body === "string" && body.trim().length > 0
    && body.length <= ATTENDANCE_EMAIL_BODY_LIMIT;
}

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

export function renderAttendanceConfirmation(
  copy: AttendanceEmailCopy,
  recipient: string,
  event: {
    title: string;
    event_date?: string | null;
    start_time?: string | null;
    end_time?: string | null;
    location?: string | null;
  },
) {
  const fields = { nama: recipient, acara: event.title };
  const personalize = (message: string) =>
    message.replace(/\{(nama|acara)\}/g, (_, key: keyof typeof fields) => fields[key]);
  const subject = personalize(copy.subject).replace(/[\r\n]+/g, " ").trim();
  const body = personalize(copy.body).trim();
  const paragraphs = body.split(/\r?\n(?:[\t ]*\r?\n)+/).map((paragraph) =>
    `<p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; overflow-wrap: anywhere;">${escapeHtml(paragraph).replace(/\r?\n/g, "<br>")}</p>`,
  ).join("");
  const date = event.event_date
    ? new Date(event.event_date).toLocaleDateString("id-ID", {
        timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long", year: "numeric",
      })
    : "—";
  const time = event.start_time
    ? [event.start_time, event.end_time].filter(Boolean).map((part) => part?.slice(0, 5)).join(" – ") + " WIB"
    : "—";
  const details = [
    ["Tanggal", date],
    ["Waktu", time],
    ["Tempat", event.location || "Venue Komunitas"],
  ];
  const html = `
    <div style="box-sizing: border-box; font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #111; background: #fff; border: 1px solid #e5e7eb; overflow-wrap: anywhere;">
      <h2 style="margin: 0 0 20px; font-size: 18px; line-height: 1.4; border-bottom: 2px solid #ffe78a; padding-bottom: 8px;">Konfirmasi Kehadiran Acara</h2>
      ${paragraphs}
      <div style="background: #f9fafb; border-left: 4px solid #222; padding: 14px; margin: 20px 0;">
        <h3 style="margin: 0 0 8px; font-size: 15px;">${escapeHtml(event.title)}</h3>
        ${details.map(([label, value]) => `<p style="margin: 4px 0; font-size: 13px;"><strong>${label}</strong> · ${escapeHtml(value)}</p>`).join("")}
      </div>
      <p style="margin: 0; font-size: 11px; color: #4b5563; text-align: center;">PANGGUNG KREATOR · BANDUNG</p>
    </div>`;
  const text = [body, event.title, ...details.map(([label, value]) => `${label} · ${value}`)].join("\n");
  return { subject, text, html };
}
