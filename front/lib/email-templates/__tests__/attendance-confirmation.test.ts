import { describe, expect, it } from "vitest";
import {
  ATTENDANCE_EMAIL_TEMPLATES,
  isAttendanceEmailCopy,
  renderAttendanceConfirmation,
} from "../attendance-confirmation";

describe("attendance confirmation email", () => {
  const event = {
    title: "Workshop & Dialog",
    event_date: "2026-08-16",
    start_time: "10:00:00",
    end_time: "13:00:00",
    location: "Kafe Bandung",
  };

  it("personalizes subject and message with real attendance details", () => {
    const email = renderAttendanceConfirmation(ATTENDANCE_EMAIL_TEMPLATES[0].copy, "Rani", event);

    expect(email.subject).toBe("Senang bisa bertemu di Workshop & Dialog, Rani");
    expect(email.html).toContain("Halo Rani,");
    expect(email.html).toContain("Workshop &amp; Dialog");
    expect(email.text).toContain("Minggu, 16 Agustus 2026");
    expect(email.text).toContain("10:00 – 13:00 WIB");
    expect(email.text).toContain("Kafe Bandung");
  });

  it("renders user text safely without interpreting HTML or nested placeholders", () => {
    const email = renderAttendanceConfirmation({
      subject: "{nama} di {acara}",
      body: "Halo {nama}\nBaris kedua\n\n<img src=x>",
    }, "{acara} <b>Rani</b>", event);

    expect(email.subject).toBe("{acara} <b>Rani</b> di Workshop & Dialog");
    expect(email.html).toContain("{acara} &lt;b&gt;Rani&lt;/b&gt;<br>Baris kedua");
    expect(email.html).toContain("&lt;img src=x&gt;");
    expect(email.html).not.toContain("<img");
  });

  it("rejects invalid stored or submitted copy", () => {
    expect(isAttendanceEmailCopy(ATTENDANCE_EMAIL_TEMPLATES[1].copy)).toBe(true);
    expect(isAttendanceEmailCopy({ subject: "Halo\nSubjek kedua", body: "Pesan" })).toBe(false);
    expect(isAttendanceEmailCopy({ subject: "Halo", body: " " })).toBe(false);
  });
});
