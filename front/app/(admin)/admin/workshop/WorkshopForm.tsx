"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DatePicker } from "@/components/ui/DatePicker";
import { TimePicker } from "@/components/ui/TimePicker";
import {
  createEventAction,
  updateEventAction,
} from "@/lib/actions/event-actions";
import {
  RegistrationSettingsFields,
  buildRegistrationPayload,
  createInitialRegistrationState,
  type RegistrationFormState,
} from "../acara/RegistrationSettingsFields";
import type { TicketTypeInput } from "@/lib/events/catalog";

interface WorkshopFormProps {
  mode: "create" | "edit";
  initialEvent?: {
    id: string;
    title: string;
    description: string | null;
    event_type: string;
    event_date: string;
    start_time: string;
    end_time: string | null;
    location: string;
    capacity: number;
    is_published: boolean;
  };
  initialSettings?: Record<string, unknown> | null;
  initialPrivateAccess?: Record<string, unknown> | null;
  initialTicketTypes?: TicketTypeInput[] | null;
}

export default function WorkshopForm({
  mode,
  initialEvent,
  initialSettings,
  initialPrivateAccess,
  initialTicketTypes,
}: WorkshopFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialEvent?.title || "");
  const [eventType, setEventType] = useState(
    initialEvent?.event_type || "workshop"
  );
  const [eventDate, setEventDate] = useState(initialEvent?.event_date || "");
  const [startTime, setStartTime] = useState(
    initialEvent?.start_time ? initialEvent.start_time.slice(0, 5) : ""
  );
  const [endTime, setEndTime] = useState(
    initialEvent?.end_time ? initialEvent.end_time.slice(0, 5) : ""
  );
  const [location, setLocation] = useState(initialEvent?.location || "");
  const [capacity, setCapacity] = useState(initialEvent?.capacity || 30);

  const [registration, setRegistration] = useState<RegistrationFormState>(() => {
    const base = createInitialRegistrationState(initialEvent?.capacity || 30, {
      settings: initialSettings,
      privateAccess: initialPrivateAccess,
      ticketTypes: initialTicketTypes,
    });
    return { ...base, enabled: true };
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim() || !eventDate || !startTime || !location.trim()) {
      setError("Mohon lengkapi judul, tanggal, jam mulai, dan lokasi/platform.");
      return;
    }

    setIsSubmitting(true);
    try {
      const regPayload = buildRegistrationPayload(registration, title.trim());

      if (mode === "create") {
        const res = await createEventAction({
          title: title.trim(),
          description: registration.summary.trim(),
          event_type: eventType,
          event_date: eventDate,
          start_time: startTime,
          end_time: endTime || null,
          location: location.trim(),
          capacity,
          is_published: false,
          registration_enabled: true,
          registration: regPayload,
        });

        if (!res.success || !res.eventId) {
          throw new Error(res.error || "Gagal menyimpan draf workshop.");
        }

        toast.success("Draf workshop/kelas berhasil disimpan!");
        router.push(`/admin/workshop/${res.eventId}`);
      } else if (initialEvent) {
        const res = await updateEventAction(initialEvent.id, {
          title: title.trim(),
          description: registration.summary.trim(),
          event_type: eventType,
          event_date: eventDate,
          start_time: startTime,
          end_time: endTime || null,
          location: location.trim(),
          capacity,
          is_published: initialEvent.is_published,
          registration_enabled: true,
          registration: regPayload,
        });

        if (!res.success) {
          throw new Error(res.error || "Gagal memperbarui workshop.");
        }

        toast.success("Perubahan workshop/kelas berhasil disimpan!");
        router.push(`/admin/workshop/${initialEvent.id}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setError(msg);
      toast.error(msg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between border-b border-border-default/60 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={
              mode === "edit" && initialEvent
                ? `/admin/workshop/${initialEvent.id}`
                : "/admin/workshop"
            }
            className="w-9 h-9 rounded-full border border-border-default flex items-center justify-center hover:bg-bg-well text-text-secondary hover:text-text-primary transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted">
              [ AKADEMI · WORKSHOP & KELAS ]
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary mt-0.5">
              {mode === "create"
                ? "Buat Workshop / Kelas Baru"
                : "Edit Workshop / Kelas"}
            </h1>
          </div>
        </div>
      </div>

      <div className="bg-bg-card border border-border-default/70 rounded-3xl p-5 sm:p-8 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8 space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Judul Workshop / Kelas *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mis. Workshop Public Speaking & Storytelling"
                className="w-full h-10 px-3.5 text-xs font-medium rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>

            <div className="sm:col-span-4 space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Jenis Program *
              </label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full h-10 px-3 text-xs font-medium rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              >
                <option value="workshop">Workshop</option>
                <option value="online_class">Kelas Online</option>
                <option value="content_class">Content Class</option>
                <option value="branding_class">Branding Class</option>
                <option value="mentoring">Mentoring</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Tanggal Acara (WIB) *
              </label>
              <DatePicker value={eventDate} onChange={setEventDate} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Jam Mulai (WIB) *
              </label>
              <TimePicker value={startTime} onChange={setStartTime} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Jam Selesai (WIB)
              </label>
              <TimePicker value={endTime} onChange={setEndTime} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Kapasitas Total Kursi *
              </label>
              <input
                type="number"
                min={1}
                required
                value={capacity}
                onChange={(e) =>
                  setCapacity(Math.max(1, parseInt(e.target.value, 10) || 1))
                }
                className="w-full h-10 px-3.5 text-xs font-mono rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-text-secondary block">
              {registration.delivery_mode === "online"
                ? "Nama Platform Publik (contoh: Zoom, Google Meet) *"
                : "Nama Venue / Lokasi Tatap Muka *"}
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={
                registration.delivery_mode === "online"
                  ? "Zoom (jangan masukkan URL rapat di sini)"
                  : "Co-Working Braga Bandung"
              }
              className="w-full h-10 px-3.5 text-xs font-medium rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
            />
          </div>

          <RegistrationSettingsFields
            value={registration}
            onChange={setRegistration}
            eventTitle={title}
            eventDate={eventDate}
            startTime={startTime}
            endTime={endTime}
            location={location}
            capacity={capacity}
            lockEnabledToggle
          />

          <div className="flex items-center gap-3 pt-4 border-t border-border-default/60">
            <Link
              href={
                mode === "edit" && initialEvent
                  ? `/admin/workshop/${initialEvent.id}`
                  : "/admin/workshop"
              }
              className="flex-1 sm:flex-initial"
            >
              <button
                type="button"
                disabled={isSubmitting}
                className="w-full sm:w-32 h-10 rounded-xl border border-border-default text-xs font-bold text-text-secondary hover:bg-bg-well cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
            </Link>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 sm:flex-initial sm:w-48 h-10 rounded-xl bg-text-primary text-bg-card hover:opacity-90 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>
                  {mode === "create" ? "Simpan Draf Kelas" : "Simpan Perubahan"}
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
