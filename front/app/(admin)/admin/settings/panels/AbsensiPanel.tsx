"use client";

import { Mail } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  ATTENDANCE_EMAIL_BODY_LIMIT,
  ATTENDANCE_EMAIL_SUBJECT_LIMIT,
  ATTENDANCE_EMAIL_TEMPLATES,
  renderAttendanceConfirmation,
  type AttendanceEmailSettings,
} from "@/lib/email-templates/attendance-confirmation";

interface AbsensiPanelProps {
  value: AttendanceEmailSettings;
  onChange: (value: AttendanceEmailSettings) => void;
}

const previewEvent = {
  title: "Workshop Kreator Bandung 2026",
  event_date: "2026-08-16",
  start_time: "10:00",
  end_time: "13:00",
  location: "Kafe Komunitas Bandung",
};

export default function AbsensiPanel({ value, onChange }: AbsensiPanelProps) {
  const preview = renderAttendanceConfirmation(value.copy, "Rani", previewEvent);
  const fieldClass = "w-full rounded-xl border border-border-default bg-bg-well/40 px-3 py-2.5 text-sm text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-text-primary";

  return (
    <div className="space-y-6 rounded-2xl border border-border-default bg-bg-card p-5 shadow-xs sm:p-8">
      <div className="flex items-center gap-3 border-b border-border-default pb-5">
        <div className="shrink-0 rounded-xl border border-border-default bg-bg-well p-3">
          <Mail size={20} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-text-primary">Email Konfirmasi Kehadiran</h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            Atur email untuk peserta setelah presensi QR atau pencatatan oleh admin.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-border-default bg-bg-well/60 p-4">
        <label className="text-sm font-semibold text-text-primary" htmlFor="attendance-email-enabled">
          Kirim email konfirmasi otomatis
        </label>
        <Switch id="attendance-email-enabled" checked={value.enabled}
          onCheckedChange={(enabled) => onChange({ ...value, enabled })}
        />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-bold">Template pesan</h3>
        <p className="text-xs text-text-secondary">Pilih template untuk mengisi subjek dan pesan, lalu sesuaikan dengan gaya kamu.</p>
        <div className="flex flex-wrap gap-2">
          {ATTENDANCE_EMAIL_TEMPLATES.map((template) => {
            const selected = template.copy.subject === value.copy.subject && template.copy.body === value.copy.body;
            return (
              <button
                key={template.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ ...value, copy: { ...template.copy } })}
                className="min-h-10 rounded-full border border-border-default px-3 text-xs font-semibold hover:border-text-primary aria-pressed:border-text-primary aria-pressed:bg-text-primary aria-pressed:text-bg-card"
              >
                {template.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="attendance-email-subject" className="block text-sm font-semibold">Subjek email</label>
          <input id="attendance-email-subject" className={fieldClass} value={value.copy.subject}
            required maxLength={ATTENDANCE_EMAIL_SUBJECT_LIMIT} aria-describedby="attendance-email-fields"
            onChange={(event) => onChange({ ...value, copy: { ...value.copy, subject: event.target.value } })}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="attendance-email-body" className="block text-sm font-semibold">Isi pesan</label>
          <textarea id="attendance-email-body" className={`${fieldClass} resize-y`} rows={8}
            required maxLength={ATTENDANCE_EMAIL_BODY_LIMIT} value={value.copy.body} aria-describedby="attendance-email-fields"
            onChange={(event) => onChange({ ...value, copy: { ...value.copy, body: event.target.value } })}
          />
          <p id="attendance-email-fields" className="text-xs text-text-secondary">
            Gunakan <code>{"{nama}"}</code> untuk nama peserta dan <code>{"{acara}"}</code> untuk nama acara. Rincian acara ditambahkan otomatis di bawah pesan.
          </p>
        </div>
      </div>

      <section className="space-y-4 rounded-xl border border-border-default bg-bg-well/40 p-4 sm:p-5" aria-labelledby="attendance-email-preview">
        <div className="space-y-1 border-b border-border-default pb-3">
          <h3 id="attendance-email-preview" className="text-sm font-bold">Pratinjau email</h3>
          <p className="break-words text-xs text-text-secondary">Pengirim · Panggung Kreator</p>
          <p className="break-words text-xs text-text-secondary">Subjek · {preview.subject || "Belum diisi"}</p>
        </div>
        <div dangerouslySetInnerHTML={{ __html: preview.html }} />
      </section>
    </div>
  );
}
