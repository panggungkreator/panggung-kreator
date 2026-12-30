"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Eye,
  AlertTriangle,
  UserPlus,
  Calendar,
  MapPin,
  Pencil,
  Check,
  Info,
  Building2,
  ChevronDown,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { WorkshopFormattedText } from "@/components/WorkshopFormattedText";
import { WorkshopTextEditor } from "./WorkshopTextEditor";
import { WorkshopMapPicker } from "./WorkshopMapPicker";
import { formatTicketInput, googleMapsUrl, mergeWorkshopText, workshopExcerpt, type WorkshopCoordinates } from "@/lib/events/workshop-details";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Modal } from "@/components/ui/Modal";
import { DatePicker } from "@/components/ui/DatePicker";
import { TimePicker } from "@/components/ui/TimePicker";
import ItemFeeSelector from "@/components/admin/ItemFeeSelector";
import {
  AdminImageUpload,
  STANDARD_IMAGE_MAX_SIZE_MB,
} from "@/components/admin/AdminImageUpload";
import {
  createEventAction,
  updateEventAction,
} from "@/lib/actions/event-actions";
import { getPaymentFeeSettingsAction } from "@/lib/actions/settings-actions";
import { saveWithWorkshopImages } from "@/lib/events/workshop-images";
import { createClient } from "@/lib/supabase/client";
import {
  calculateDynamicFee,
  DEFAULT_PAYMENT_FEE_SETTINGS,
  type GlobalPaymentFeeSettings,
} from "@/lib/payments/fee-config";
import {
  generateEventSlug,
  getTicketPriceError,
  validatePublication,
  type EventSpeaker,
  type TicketAudience,
  type TicketTypeInput,
} from "@/lib/events/catalog";
import {
  buildRegistrationPayload,
  createInitialRegistrationState,
  type RegistrationFormState,
} from "../acara/RegistrationSettingsFields";

export interface WorkshopMentorOption {
  id: string;
  full_name: string;
  avatar_url: string | null;
  occupation: string | null;
  description: string | null;
}

export interface WorkshopVenueOption {
  id: string;
  name: string;
  address: string;
  use_count?: number;
}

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
  mentors?: WorkshopMentorOption[];
  venues?: WorkshopVenueOption[];
}

type OptionalSectionKey =
  | "publish"
  | "benefits"
  | "access"
  | "window"
  | "speakers"
  | "operations";

const OPERATIONAL_OPTIONS = [
  { key: "qr_checkin", label: "QR Check-in peserta" },
  { key: "online_access", label: "Akses Zoom / Google Meet" },
  { key: "reminders", label: "Pengingat otomatis H-1" },
  { key: "certificate", label: "Sertifikat peserta" },
  { key: "voucher", label: "Dukungan kode voucher" },
  { key: "waitlist", label: "Daftar tunggu (waitlist)" },
] as const;

const PROGRAM_TYPE_LABELS: Record<string, string> = {
  workshop: "Workshop",
  online_class: "Kelas Online",
  content_class: "Content Class",
  branding_class: "Branding Class",
  mentoring: "Mentoring",
};

const FIELD_INPUT_CLASS =
  "h-10 rounded-[10px] border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-3 text-xs md:text-xs font-medium text-text-primary placeholder:text-text-muted focus-visible:border-zinc-900 dark:focus-visible:border-zinc-300 focus-visible:ring-2 focus-visible:ring-zinc-900/10 dark:focus-visible:ring-white/15";

const FIELD_SELECT_TRIGGER_CLASS =
  "h-10 rounded-[10px] border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-3 text-xs font-medium text-text-primary focus:border-zinc-900 dark:focus:border-zinc-300";

const FIELD_LABEL_CLASS =
  "text-[11px] font-semibold text-text-secondary mb-1.5";

function formatRupiahDisplay(amount: number): string {
  if (!amount || amount <= 0) return "";
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}

function parseDigitsToInt(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return 0;
  return parseInt(digits, 10) || 0;
}

function RegistrationDateTime({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [date, time = ""] = value.split("T");
  return (
    <fieldset id={id} className="min-w-0 space-y-2">
      <legend className={FIELD_LABEL_CLASS}>{label}</legend>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_auto] items-center gap-2">
        <DatePicker
          aria-label={`Tanggal ${label.toLowerCase()}`}
          value={date}
          onChange={(next) => onChange(`${next}T${time || "00:00"}`)}
          className={`${FIELD_INPUT_CLASS} gap-1.5 [&>svg]:mr-0 [&>svg]:size-3.5`}
        />
        <TimePicker
          aria-label={`Jam ${label.toLowerCase()}`}
          disabled={!date}
          value={time}
          onChange={(next) => onChange(`${date}T${next}`)}
          className={`${FIELD_INPUT_CLASS} gap-1.5 [&>svg]:size-3.5 [&>svg]:shrink-0`}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Hapus waktu ${label.toLowerCase()}`}
          disabled={!value}
          onClick={() => onChange("")}
          className="size-8"
        >
          <X size={14} aria-hidden="true" />
        </Button>
      </div>
    </fieldset>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getInitialOpenSections(
  reg: RegistrationFormState,
  mode: "create" | "edit"
): Record<OptionalSectionKey, boolean> {
  if (mode === "create") {
    return {
      publish: false,
      benefits: false,
      access: false,
      window: false,
      speakers: false,
      operations: false,
    };
  }

  return {
    publish: false,
    benefits: Boolean(reg.benefitsText.trim()),
    access: Boolean(reg.location_instructions.trim()),
    window: Boolean(
      reg.registration_opens_at.trim() || reg.registration_closes_at.trim()
    ),
    speakers: false,
    operations: OPERATIONAL_OPTIONS.some(({ key }) => reg.options[key]),
  };
}

export default function WorkshopForm({
  mode,
  initialEvent,
  initialSettings,
  initialPrivateAccess,
  initialTicketTypes,
  mentors = [],
  venues = [],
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
  const [capacity, setCapacity] = useState<number>(
    mode === "edit" ? initialEvent?.capacity || 0 : 0
  );
  const [priceDrafts, setPriceDrafts] = useState<(string | undefined)[]>([]);
  const priceSelection = useRef<{ input: HTMLInputElement; caret: number } | null>(null);

  useLayoutEffect(() => {
    const selection = priceSelection.current;
    priceSelection.current = null;
    if (selection && document.activeElement === selection.input) {
      selection.input.setSelectionRange(selection.caret, selection.caret);
    }
  });

  const [registration, setRegistration] = useState<RegistrationFormState>(() => {
    const base = createInitialRegistrationState(
      mode === "edit" ? initialEvent?.capacity || 0 : 0,
      {
        settings: initialSettings,
        privateAccess: initialPrivateAccess,
        ticketTypes: initialTicketTypes,
      }
    );
    if (mode === "create") {
      return {
        ...base,
        enabled: true,
        ticket_types: [
          {
            name: "Umum",
            price: 0,
            quota: 0,
            audience: "public",
            sort_order: 0,
          },
        ],
      };
    }
    return {
      ...base,
      enabled: true,
    };
  });
  const [posterAltEdited, setPosterAltEdited] = useState(Boolean(registration.poster_alt));
  const posterAlt = posterAltEdited ? registration.poster_alt : title.trim();
  const [ticketSettingsOpen, setTicketSettingsOpen] = useState(() =>
    registration.ticket_types.length > 1 || registration.ticket_types.some((ticket) =>
      ticket.name !== "Umum" || ticket.audience !== "public" || ticket.fee_mode === "custom"
    )
  );
  const separateCapacity = registration.ticket_types.length !== 1 ||
    (mode === "edit" && (initialTicketTypes?.length ?? 0) > 0 &&
      initialEvent?.capacity !== initialTicketTypes?.[0]?.quota) ||
    registration.ticket_types[0]?.quota !== capacity;
  const description = mergeWorkshopText(registration.summary, registration.full_description, registration.options.workshop);
  const descriptionText = description.text || (!registration.options.workshop?.singleDescription ? initialEvent?.description || "" : "");

  const storedCoordinates = registration.options.workshop?.coordinates;
  const [includeMaps, setIncludeMaps] = useState(
    () => registration.delivery_mode === "offline" && Boolean(googleMapsUrl(storedCoordinates))
  );
  const [mapPoint, setMapPoint] = useState<WorkshopCoordinates | null>(
    () => googleMapsUrl(storedCoordinates) ? storedCoordinates ?? null : null
  );
  const [pointVenue, setPointVenue] = useState(location.trim());
  const needsMapConfirmation = Boolean(mapPoint && pointVenue !== location.trim());
  const coordinates = includeMaps && registration.delivery_mode === "offline" && !needsMapConfirmation
    ? mapPoint : null;
  const mapsUrl = googleMapsUrl(coordinates);

  const [openSections, setOpenSections] = useState<
    Record<OptionalSectionKey, boolean>
  >(() => getInitialOpenSections(registration, mode));

  const [mentorPickerKey, setMentorPickerKey] = useState(0);
  const [editingSpeakerIdx, setEditingSpeakerIdx] = useState<number | null>(
    null
  );
  const [isVenueDropdownOpen, setIsVenueDropdownOpen] = useState(false);
  const venueContainerRef = useRef<HTMLDivElement>(null);
  const [globalFeeSettings, setGlobalFeeSettings] =
    useState<GlobalPaymentFeeSettings>(DEFAULT_PAYMENT_FEE_SETTINGS);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewRole, setPreviewRole] = useState<"guest" | "member">("guest");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const draftImages = useRef(new Map<string, File>());

  useEffect(() => {
    const drafts = draftImages.current;
    return () => {
      for (const url of drafts.keys()) URL.revokeObjectURL(url);
      drafts.clear();
    };
  }, []);
  const [error, setError] = useState("");

  useEffect(() => {
    getPaymentFeeSettingsAction()
      .then((res) => setGlobalFeeSettings(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        venueContainerRef.current &&
        !venueContainerRef.current.contains(event.target as Node)
      ) {
        setIsVenueDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredVenues = useMemo(() => {
    if (!location.trim()) return venues;
    const q = location.toLowerCase().trim();
    return venues.filter((v) => {
      const vName = v.name.toLowerCase();
      const vAddr = (v.address || "").toLowerCase();
      return vName.includes(q) || (vAddr && vAddr !== vName && vAddr.includes(q));
    });
  }, [location, venues]);

  const matchedVenue = useMemo(() => {
    if (!location.trim()) return null;
    const q = location.toLowerCase().trim();
    return venues.find((v) => {
      const vName = v.name.toLowerCase().trim();
      const vAddr = (v.address || "").toLowerCase().trim();
      const hasDistinct = vAddr && vAddr !== vName;
      return (
        vName === q ||
        (hasDistinct && `${vName} - ${vAddr}` === q) ||
        (hasDistinct && `${vName}, ${vAddr}` === q) ||
        (hasDistinct && vAddr === q)
      );
    });
  }, [location, venues]);

  const handleSelectVenue = (venue: WorkshopVenueOption) => {
    const hasDistinct =
      venue.address &&
      venue.address.trim().toLowerCase() !== venue.name.trim().toLowerCase();
    setLocation(hasDistinct ? `${venue.name} - ${venue.address.trim()}` : venue.name);
    setIsVenueDropdownOpen(false);
  };

  const patchReg = (partial: Partial<RegistrationFormState>) => {
    setRegistration((prev) => ({ ...prev, ...partial }));
  };

  const updateDescription = (text: string, html: string | null) => {
    setRegistration((prev) => ({
      ...prev,
      summary: workshopExcerpt(text),
      full_description: text,
      options: {
        ...prev.options,
        workshop: { ...prev.options.workshop, summaryHtml: null, descriptionHtml: html, singleDescription: true },
      },
    }));
  };

  const releaseDraftImage = (url = "") => {
    if (draftImages.current.delete(url)) URL.revokeObjectURL(url);
  };

  const stageImage = (previousUrl: string | undefined, file: File | null) => {
    releaseDraftImage(previousUrl);
    if (!file) return "";
    const url = URL.createObjectURL(file);
    draftImages.current.set(url, file);
    return url;
  };

  const toggleOptionalSection = (key: OptionalSectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const effectiveSlug = registration.slugTouched
    ? registration.slug
    : generateEventSlug(title);

  const totalTicketQuota = registration.ticket_types.reduce(
    (sum, t) => sum + (Number(t.quota) || 0),
    0
  );
  const quotaExceeded = capacity > 0 && totalTicketQuota > capacity;
  const benefits = registration.benefitsText.split("\n");

  const updateTicket = (idx: number, partial: Partial<TicketTypeInput>) => {
    const nextTickets = registration.ticket_types.map((t, i) =>
      i === idx ? { ...t, ...partial } : t
    );
    patchReg({ ticket_types: nextTickets });
    if (!separateCapacity && partial.quota !== undefined) setCapacity(partial.quota);
  };

  const updatePrice = (event: React.ChangeEvent<HTMLInputElement>, idx: number) => {
    const input = event.currentTarget;
    let raw = input.value;
    let caret = input.selectionStart ?? raw.length;
    const edit = event.nativeEvent as InputEvent;
    const previous = registration.ticket_types[idx].price;
    if (priceDrafts[idx] === undefined &&
        (edit.inputType?.startsWith("delete") || /^\d+$/.test(edit.data ?? ""))) {
      const previousDigits = previous ? String(previous) : "";
      const digits = raw.replace(/\./g, "");
      caret = raw.slice(0, caret).replace(/\./g, "").length;
      raw = digits;
      if (digits === previousDigits && edit.inputType?.startsWith("delete")) {
        const adjacent = edit.inputType.endsWith("Backward") ? caret - 1 : caret;
        if (adjacent >= 0 && adjacent < digits.length) {
          raw = digits.slice(0, adjacent) + digits.slice(adjacent + 1);
          caret = adjacent;
        }
      }
    }
    const result = formatTicketInput(raw, caret);
    priceSelection.current = { input, caret: result.caret };
    setPriceDrafts((drafts) => Object.assign(Array.from(drafts), {
      [idx]: Number.isNaN(result.price) || result.display === "0" ? result.display : undefined,
    }));
    updateTicket(idx, { price: result.price });
  };

  const addTicket = () => {
    patchReg({
      multiTicket: true,
      ticket_types: [
        ...registration.ticket_types,
        {
          name: "",
          price: 0,
          quota: 0,
          audience: "public",
          sort_order: registration.ticket_types.length,
        },
      ],
    });
  };

  const removeTicket = (idx: number) => {
    if (registration.ticket_types.length <= 1) return;
    setPriceDrafts((drafts) => Array.from(drafts).filter((_, i) => i !== idx));
    const nextTickets = registration.ticket_types.filter((_, i) => i !== idx);
    patchReg({
      multiTicket: nextTickets.length > 1,
      ticket_types: nextTickets,
    });
  };

  const updateSpeaker = (idx: number, partial: Partial<EventSpeaker>) => {
    const nextSpeakers = registration.speakers.map((s, i) =>
      i === idx ? { ...s, ...partial } : s
    );
    patchReg({ speakers: nextSpeakers });
  };

  const addExternalSpeaker = () => {
    const nextIdx = registration.speakers.length;
    patchReg({
      speakers: [
        ...registration.speakers,
        { name: "", role: "", bio: "", photo_url: "" },
      ],
    });
    setEditingSpeakerIdx(nextIdx);
  };

  const handleSelectMentor = (mentorId: string) => {
    setMentorPickerKey((k) => k + 1);
    const found = mentors.find((m) => m.id === mentorId);
    if (!found) return;

    const alreadyAdded = registration.speakers.some(
      (s) => s.name.trim().toLowerCase() === found.full_name.trim().toLowerCase()
    );
    if (alreadyAdded) {
      toast.info(`${found.full_name} sudah ada di daftar pembicara.`);
      return;
    }

    patchReg({
      speakers: [
        ...registration.speakers,
        {
          name: found.full_name,
          role: found.occupation || "Mentor Panggung Kreator",
          bio: found.description || "",
          photo_url: found.avatar_url || "",
        },
      ],
    });
    setEditingSpeakerIdx(null);
    toast.success(`${found.full_name} ditambahkan sebagai pembicara.`);
  };

  const removeSpeaker = (idx: number) => {
    releaseDraftImage(registration.speakers[idx]?.photo_url);
    const nextSpeakers = registration.speakers.filter((_, i) => i !== idx);
    patchReg({ speakers: nextSpeakers });
    if (editingSpeakerIdx === idx) {
      setEditingSpeakerIdx(null);
    } else if (editingSpeakerIdx !== null && editingSpeakerIdx > idx) {
      setEditingSpeakerIdx(editingSpeakerIdx - 1);
    }
  };

  const isMentorSpeaker = (speakerName: string) =>
    mentors.some(
      (m) => m.full_name.trim().toLowerCase() === speakerName.trim().toLowerCase()
    );

  const registrationPayload = () => buildRegistrationPayload(
    { ...registration, poster_alt: registration.poster_url ? posterAlt : registration.poster_alt },
    title.trim()
  );

  const focusField = (id: string, selector?: string) => {
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      const field = selector ? target?.querySelector<HTMLElement>(selector) : target;
      (field ?? target)?.focus();
    });
  };

  const checkPublication = () => {
    const issues = validatePublication({
      ...registrationPayload(),
      title, slug: effectiveSlug, event_date: eventDate, start_time: startTime, end_time: endTime,
      location, capacity,
    }, new Date(), globalFeeSettings);
    const targets: Record<string, string> = {
      title: "ws-title", slug: "ws-title", summary: "ws-description", full_description: "ws-description",
      delivery_mode: "ws-delivery-mode", event_date: "ws-event-date", start_time: "ws-start-time",
      end_time: "ws-end-time", location: "ws-location", capacity: "ws-capacity",
      location_instructions: "ws-location-notes", poster_url: "ws-poster", poster_alt: "ws-poster-alt",
      support_contact: "ws-contact", refund_policy: "ws-refund", private_access: "ws-meet-url",
      registration_opens_at: "ws-registration-opens", registration_closes_at: "ws-registration-closes",
    };
    if (!issues.length) {
      setError("");
      toast.success("Syarat terbit lengkap. Simpan perubahan, lalu terbitkan dari detail workshop.");
      return;
    }
    const fields = issues.map(({ field }) => field);
    setOpenSections((prev) => ({
      ...prev,
      publish: prev.publish || fields.some((field) => ["poster_url", "poster_alt", "support_contact", "refund_policy", "private_access"].includes(field)),
      access: prev.access || fields.includes("location_instructions"),
      window: prev.window || fields.some((field) => field.startsWith("registration_")),
      speakers: prev.speakers || fields.some((field) => field.startsWith("speakers.")),
    }));
    const first = issues[0];
    const ticketField = /^ticket_types\.(\d+)\.(price|quota|name)$/.exec(first.field);
    if (ticketField?.[2] === "name") setTicketSettingsOpen(true);
    setError(first.message);
    const target = ticketField
      ? `ws-${ticketField[2] === "name" ? "ticket" : ticketField[2]}-${ticketField[1]}`
      : targets[first.field];
    if (target) focusField(target, ["ws-poster", "ws-event-date", "ws-start-time", "ws-end-time", "ws-registration-opens", "ws-registration-closes"].includes(target) ? "button" : undefined);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    const invalidPrice = registration.ticket_types.findIndex((ticket) => getTicketPriceError(ticket, globalFeeSettings));
    if (invalidPrice >= 0) {
      setError(`Periksa harga tiket kategori #${invalidPrice + 1}.`);
      document.getElementById(`ws-price-${invalidPrice}`)?.focus();
      return;
    }

    if (!title.trim() || !eventDate || !startTime || !location.trim()) {
      setError("Lengkapi judul, tanggal, jam mulai, dan lokasi atau platform.");
      return;
    }

    if (capacity < 1) {
      setError("Kapasitas kursi minimal 1.");
      return;
    }

    const hasZeroQuotaTicket = registration.ticket_types.some(
      (t) => (Number(t.quota) || 0) < 1
    );
    if (hasZeroQuotaTicket) {
      setError("Kuota setiap kategori tiket minimal 1.");
      return;
    }

    if (totalTicketQuota > capacity) {
      setError(
        `Total kuota tiket (${totalTicketQuota}) tidak boleh melebihi kapasitas acara (${capacity}).`
      );
      return;
    }

    if (registration.delivery_mode === "offline" && includeMaps && !mapsUrl) {
      setError(needsMapConfirmation
        ? "Pilih ulang atau konfirmasi titik Google Maps untuk venue baru."
        : "Pilih atau tempel koordinat Google Maps yang valid.");
      document.getElementById("ws-map-point")?.focus();
      return;
    }

    const { registration_opens_at: opens, registration_closes_at: closes } = registration;
    if (opens && closes && opens >= closes) {
      setError("Waktu tutup pendaftaran harus setelah waktu buka.");
      setOpenSections((prev) => ({ ...prev, window: true }));
      focusField("ws-registration-closes", "button");
      return;
    }

    const phone = registration.support_contact.trim();
    const previousPhone = typeof initialSettings?.support_contact === "string"
      ? initialSettings.support_contact.trim()
      : "";
    const phoneDigits = phone.replace(/\D/g, "").length;
    if (phone && phone !== previousPhone &&
        (!/^\+?[\d\s()-]+$/.test(phone) || phoneDigits < 7 || phoneDigits > 15)) {
      setError("Kontak bantuan harus berupa nomor telepon, misalnya +62 812 3456 7890.");
      setOpenSections((prev) => ({ ...prev, publish: true }));
      focusField("ws-contact");
      return;
    }

    setIsSubmitting(true);
    try {
      const regPayload = registrationPayload();
      regPayload.options = {
        ...regPayload.options,
        workshop: { ...registration.options.workshop, coordinates },
      };

      const drafts = new Map(draftImages.current);
      const eventId = await saveWithWorkshopImages(createClient(), regPayload, drafts, async (images) => {
        const data = {
          title: title.trim(),
          description: registration.options.workshop?.singleDescription
            ? registration.summary.trim()
            : initialEvent?.description ?? registration.summary.trim(),
          event_type: eventType,
          event_date: eventDate,
          start_time: startTime,
          end_time: endTime || null,
          location: location.trim(),
          capacity,
          is_published: initialEvent?.is_published ?? false,
          registration_enabled: true,
          registration: images,
        };

        if (mode === "create") {
          const res = await createEventAction(data);
          if (!res.success || !res.eventId) {
            throw new Error(res.error || "Gagal menyimpan draf workshop.");
          }
          return res.eventId;
        }
        if (!initialEvent) throw new Error("Data workshop tidak ditemukan.");
        const res = await updateEventAction(initialEvent.id, data);
        if (!res.success) {
          throw new Error(res.error || "Gagal memperbarui workshop.");
        }
        return initialEvent.id;
      });

      toast.success(mode === "create" ? "Draf workshop berhasil disimpan." : "Perubahan workshop berhasil disimpan.");
      router.push(`/admin/workshop/${eventId}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setError(msg);
      toast.error(msg);
      setIsSubmitting(false);
    }
  };

  const backHref =
    mode === "edit" && initialEvent
      ? `/admin/workshop/${initialEvent.id}`
      : "/admin/workshop";

  const formattedDatePreview = eventDate
    ? new Date(eventDate).toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Tanggal belum diatur";

  const optionalChips: { key: OptionalSectionKey; label: string }[] = [
    { key: "benefits", label: "Poin Manfaat" },
    { key: "access", label: "Petunjuk lokasi" },
    { key: "window", label: "Periode Pendaftaran" },
    { key: "operations", label: "Fitur Operasional" },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto pb-20">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-border-default">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={backHref}
            aria-label="Kembali ke daftar workshop"
            className="w-9 h-9 rounded-full bg-bg-card border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-bg-well transition-colors shrink-0"
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-text-primary sm:text-2xl">
              {mode === "create"
                ? "Buat Workshop"
                : "Edit Workshop"}
            </h1>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setPreviewOpen(true)}
          className="h-9 px-4 rounded-full border-zinc-300 dark:border-zinc-700 bg-bg-card hover:bg-bg-well text-xs font-semibold text-text-primary cursor-pointer shrink-0"
        >
          <Eye size={14} aria-hidden="true" />
          <span>Pratinjau</span>
        </Button>
      </div>

      {/* Single-Column Form Following Reference Event Structure */}
      <div className="bg-transparent sm:bg-bg-card border-0 sm:border border-zinc-200/90 dark:border-zinc-800 p-1 sm:p-8 rounded-none sm:rounded-3xl space-y-8">
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 p-3.5 rounded-xl bg-[#FFF0F0] dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-[#DC2626] dark:text-red-300 text-xs font-medium"
          >
            <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Poster & Identitas Acara */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-default/70">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-text-primary tracking-tight">
                Informasi Workshop
              </h2>
            </div>

          </div>

          <div>
            <Label htmlFor="ws-title" className={FIELD_LABEL_CLASS}>
              Judul Workshop / Kelas <span className="text-red-500">*</span>
            </Label>
            <Input
              id="ws-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Workshop Public Speaking & Storytelling"
              className={FIELD_INPUT_CLASS}
            />
            {effectiveSlug && (
              <p className="text-[11px] text-text-muted mt-1.5 font-mono truncate">
                /acara/{effectiveSlug}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="ws-program-type" className={FIELD_LABEL_CLASS}>Jenis Program</Label>
              <select id="ws-program-type" value={eventType} onChange={(e) => setEventType(e.target.value)}
                className={`w-full border ${FIELD_INPUT_CLASS}`}>
                {!PROGRAM_TYPE_LABELS[eventType] && <option value={eventType}>{eventType}</option>}
                {Object.entries(PROGRAM_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="ws-delivery-mode" className={FIELD_LABEL_CLASS}>Moda Pelaksanaan</Label>
              <select
                id="ws-delivery-mode"
                value={registration.delivery_mode}
                onChange={(e) => patchReg({ delivery_mode: e.target.value === "online" ? "online" : "offline" })}
                className={`w-full border ${FIELD_INPUT_CLASS}`}
              >
                <option value="offline">Tatap Muka</option>
                <option value="online">Online</option>
              </select>
            </div>
          </div>

          <div>
            <Label id="ws-description-label" className={FIELD_LABEL_CLASS}>
              Deskripsi Workshop
            </Label>
            <WorkshopTextEditor
              id="ws-description"
              labelId="ws-description-label"
              text={descriptionText}
              html={description.html}
              onChange={updateDescription}
              placeholder="Tulis topik, manfaat, dan kegiatan selama workshop."
            />
            <p className="mt-1.5 text-xs text-text-muted">
              Ketik <kbd>-</kbd> untuk poin, <kbd>1.</kbd> untuk nomor, atau <kbd>##</kbd> untuk subjudul, lalu tekan spasi.
            </p>
          </div>
        </section>

        {/* 2. Jadwal & Lokasi (Stacked Display Block) */}
        <section className="space-y-4 pt-2 border-t border-border-default/70">
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-border-default/70">
            <h2 className="text-sm font-bold text-text-primary tracking-tight">
              Tanggal, Waktu & Lokasi
            </h2>
          </div>

          <div className="space-y-4">
            {/* Block 1: Tanggal & Waktu */}
            <div className="p-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
                <Calendar
                  size={14}
                  className="text-text-secondary"
                  aria-hidden="true"
                />
                <span>Tanggal & Waktu (WIB)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div id="ws-event-date">
                  <Label className={FIELD_LABEL_CLASS}>
                    Tanggal Acara <span className="text-red-500">*</span>
                  </Label>
                  <DatePicker value={eventDate} onChange={setEventDate} />
                </div>
                <div id="ws-start-time">
                  <Label className={FIELD_LABEL_CLASS}>
                    Jam Mulai <span className="text-red-500">*</span>
                  </Label>
                  <TimePicker value={startTime} onChange={setStartTime} />
                </div>
                <div id="ws-end-time">
                  <Label className={FIELD_LABEL_CLASS}>Jam Selesai</Label>
                  <TimePicker value={endTime} onChange={setEndTime} />
                </div>
              </div>
            </div>

            {/* Block 2: Lokasi / Platform */}
            <div
              ref={venueContainerRef}
              className="p-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
                  <MapPin
                    size={14}
                    className="text-text-secondary"
                    aria-hidden="true"
                  />
                  <span>
                    {registration.delivery_mode === "online"
                      ? "Platform Online"
                      : "Lokasi Tatap Muka / Venue"}
                  </span>
                </div>

                {registration.delivery_mode === "offline" && (
                  <>
                    {matchedVenue ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#15803D] dark:text-emerald-300 bg-[#EDFFF4] dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                        <Building2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Venue Terdaftar: {matchedVenue.name}</span>
                      </span>
                    ) : location.trim() ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#EA580C] dark:text-orange-300 bg-[#FFF4EE] dark:bg-orange-950/60 px-2 py-0.5 rounded-md">
                        <span>Venue Baru (Auto-Save)</span>
                      </span>
                    ) : null}
                  </>
                )}
              </div>

              <div>
                <Label htmlFor="ws-location" className={FIELD_LABEL_CLASS}>
                  {registration.delivery_mode === "online"
                    ? "Nama Platform Publik"
                    : "Pilih Venue atau Ketik Lokasi Baru"}{" "}
                  <span className="text-red-500">*</span>
                </Label>

                {registration.delivery_mode === "online" ? (
                  <Input
                    id="ws-location"
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Contoh: Zoom atau Google Meet"
                    className={FIELD_INPUT_CLASS}
                  />
                ) : (
                  <div className="relative">
                    <div className="relative flex items-center">
                      <Input
                        id="ws-location"
                        type="text"
                        required
                        value={location}
                        onFocus={() => setIsVenueDropdownOpen(true)}
                        onChange={(e) => {
                          setLocation(e.target.value);
                          setIsVenueDropdownOpen(true);
                        }}
                        placeholder="Pilih dari daftar venue atau ketik nama lokasi baru..."
                        className={`${FIELD_INPUT_CLASS} pr-16`}
                      />
                      <div className="absolute right-2 flex items-center gap-0.5">
                        {location && (
                          <button
                            type="button"
                            aria-label="Hapus lokasi"
                            onClick={() => {
                              setLocation("");
                              setIsVenueDropdownOpen(true);
                            }}
                            className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-well transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Buka daftar venue"
                          onClick={() =>
                            setIsVenueDropdownOpen((open) => !open)
                          }
                          className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-well transition-colors cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              isVenueDropdownOpen ? "rotate-180" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {isVenueDropdownOpen && (
                      <div className="absolute left-0 right-0 top-11 z-50 bg-bg-card border border-border-default rounded-2xl shadow-lg overflow-hidden">
                        <div className="px-3.5 py-2 border-b border-border-default/60 bg-bg-well/50 flex items-center justify-between text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                          <span>Daftar Venue Tersimpan</span>
                          <span className="tabular-nums">
                            {filteredVenues.length} venue
                          </span>
                        </div>

                        <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                          {filteredVenues.map((v) => {
                            const vName = v.name.trim();
                            const vAddr = (v.address || "").trim();
                            const hasDistinct =
                              vAddr &&
                              vAddr.toLowerCase() !== vName.toLowerCase();
                            const locLower = location.trim().toLowerCase();
                            const isSelected =
                              locLower === vName.toLowerCase() ||
                              (hasDistinct &&
                                locLower ===
                                  `${vName.toLowerCase()} - ${vAddr.toLowerCase()}`);

                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => handleSelectVenue(v)}
                                className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-bg-well font-bold text-text-primary"
                                    : "text-text-secondary hover:bg-bg-well hover:text-text-primary"
                                }`}
                              >
                                <Building2
                                  className="w-4 h-4 shrink-0 mt-0.5 text-text-muted"
                                  aria-hidden="true"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-text-primary truncate">
                                      {v.name}
                                    </span>
                                    {v.use_count && v.use_count > 0 ? (
                                      <span className="text-[10px] text-text-muted tabular-nums">
                                        ({v.use_count}x)
                                      </span>
                                    ) : null}
                                  </div>
                                  {hasDistinct && (
                                    <p className="text-[11px] text-text-muted truncate mt-0.5">
                                      {v.address}
                                    </p>
                                  )}
                                </div>
                                {isSelected && (
                                  <Check
                                    className="w-4 h-4 text-text-primary shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}

                          {location.trim() && !matchedVenue && (
                            <button
                              type="button"
                              onClick={() => setIsVenueDropdownOpen(false)}
                              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-left text-xs bg-[#FFF4EE] dark:bg-orange-950/40 text-[#EA580C] dark:text-orange-300 font-semibold cursor-pointer mt-1"
                            >
                              <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                Gunakan lokasi baru: &ldquo;{location.trim()}&rdquo;
                              </span>
                            </button>
                          )}

                          {filteredVenues.length === 0 && !location.trim() && (
                            <p className="text-xs text-text-muted text-center py-4">
                              Belum ada data venue. Ketik nama lokasi secara manual.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-text-muted mt-1.5">
                  {registration.delivery_mode === "online"
                    ? "Tautan akses rapat dibagikan privat setelah pendaftaran terkonfirmasi. Isi aksesnya di bagian Sebelum terbit."
                    : "Pilih dari database venue atau ketik nama lokasi baru secara manual."}
                </p>
              </div>
              {registration.delivery_mode === "offline" && (
                <div className="space-y-3 border-t border-border-default pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="ws-maps" className="cursor-pointer text-xs font-semibold">
                      Sertakan Google Maps
                    </Label>
                    <Switch id="ws-maps" checked={includeMaps} onCheckedChange={setIncludeMaps} />
                  </div>
                  {includeMaps && (
                    <WorkshopMapPicker
                      value={mapPoint}
                      venue={location.trim()}
                      needsConfirmation={needsMapConfirmation}
                      onChange={(point) => {
                        setMapPoint(point);
                        setPointVenue(location.trim());
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Tiket & Kuota */}
        <section className="space-y-4 pt-2 border-t border-border-default/70">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border-default/70">
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-bold text-text-primary tracking-tight">
                Tiket & Kuota
              </h2>
            </div>

            {separateCapacity && <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="ws-capacity"
                  className="text-[11px] font-semibold text-text-secondary whitespace-nowrap"
                >
                  Kapasitas Total <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="ws-capacity"
                  type="text"
                  inputMode="numeric"
                  required
                  value={capacity || ""}
                  onChange={(e) => setCapacity(parseDigitsToInt(e.target.value))}
                  placeholder="0"
                  className={`${FIELD_INPUT_CLASS} w-20 tabular-nums`}
                />
              </div>
              <span className="text-[11px] text-text-secondary tabular-nums">
                Kuota dialokasikan <strong className="text-text-primary">{totalTicketQuota} / {capacity}</strong>
              </span>
            </div>}
            <Button type="button" variant="outline" size="sm" aria-expanded={ticketSettingsOpen}
              onClick={() => setTicketSettingsOpen((open) => !open)}>Atur tiket</Button>
          </div>

          {quotaExceeded && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[#FFF0F0] dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-[#DC2626] dark:text-red-300 text-xs font-medium">
              <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
              <span>
                Total kuota tiket ({totalTicketQuota}) melebihi kapasitas acara ({capacity}).
              </span>
            </div>
          )}

          <div className="space-y-3">
            {registration.ticket_types.map((ticket, idx) => {
              const priceError = getTicketPriceError(ticket, globalFeeSettings);
              const fee = priceError ? 0 : calculateDynamicFee(ticket.price, globalFeeSettings, ticket).feeAmount;
              return (
              <div
                key={ticket.id || idx}
                className="p-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3"
              >
                <div className={`grid grid-cols-2 gap-3 ${ticketSettingsOpen ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.65fr)_minmax(0,1.25fr)]" : ""}`}>
                  <div hidden={!ticketSettingsOpen} className="col-span-2 lg:col-span-1">
                    <Label htmlFor={`ws-ticket-${idx}`} className={FIELD_LABEL_CLASS}>Nama Tiket</Label>
                    <Input
                      id={`ws-ticket-${idx}`}
                      type="text"
                      value={ticket.name}
                      onChange={(e) =>
                        updateTicket(idx, { name: e.target.value })
                      }
                      placeholder="Umum"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                  <div className="min-w-0">
                    <Label htmlFor={`ws-price-${idx}`} className={FIELD_LABEL_CLASS}>
                      Harga Tiket
                    </Label>
                    <InputGroup className={FIELD_INPUT_CLASS + " px-0"}>
                      <InputGroupAddon aria-hidden="true" className="ps-3 text-xs">Rp</InputGroupAddon>
                      <InputGroupInput
                        id={`ws-price-${idx}`}
                        aria-describedby={`ws-price-hint-${idx}`}
                        aria-invalid={Boolean(priceError)}
                        type="text"
                        inputMode="numeric"
                        value={priceDrafts[idx] ?? (ticket.price ? ticket.price.toLocaleString("id-ID") : "")}
                        onChange={(e) => updatePrice(e, idx)}
                        placeholder="0"
                        className="h-full min-w-0 pe-3 text-xs tabular-nums md:text-xs"
                      />
                    </InputGroup>
                    <p id={`ws-price-hint-${idx}`} className={`mt-1 text-[11px] ${priceError ? "text-red-700 dark:text-red-300" : "text-text-muted"}`}>
                      {priceError || "Rp 0 untuk tiket gratis"}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <Label htmlFor={`ws-quota-${idx}`} className={FIELD_LABEL_CLASS}>Kuota</Label>
                    <Input
                      id={`ws-quota-${idx}`}
                      type="text"
                      inputMode="numeric"
                      value={ticket.quota || ""}
                      onChange={(e) =>
                        updateTicket(idx, {
                          quota: parseDigitsToInt(e.target.value),
                        })
                      }
                      placeholder="0"
                      className={`${FIELD_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div hidden={!ticketSettingsOpen} className={ticketSettingsOpen ? "col-span-2 flex items-start gap-1.5 lg:col-span-1" : ""}>
                    <div className="flex-1 min-w-0">
                      <Label htmlFor={`ws-audience-${idx}`} className={FIELD_LABEL_CLASS}>
                        Syarat Peserta
                      </Label>
                      <Select
                        value={ticket.audience}
                        onValueChange={(val) =>
                          updateTicket(idx, {
                            audience: val as TicketAudience,
                          })
                        }
                      >
                        <SelectTrigger id={`ws-audience-${idx}`} className={FIELD_SELECT_TRIGGER_CLASS}>
                          <SelectValue placeholder="Pilih syarat" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public">Umum</SelectItem>
                          <SelectItem value="member">Khusus Member</SelectItem>
                          <SelectItem value="invite">Undangan</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {registration.ticket_types.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Hapus kategori tiket"
                        onClick={() => removeTicket(idx)}
                        className="mt-[22px] h-10 w-10 rounded-[10px] border-zinc-300 dark:border-zinc-700 text-red-500 hover:bg-red-500/10 hover:text-red-600 shrink-0 cursor-pointer"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>

                {!ticketSettingsOpen && fee > 0 && (
                  <p className="text-xs text-text-muted">Biaya admin {formatRupiahDisplay(fee)} · Total {formatRupiahDisplay(ticket.price + fee)}</p>
                )}
                {ticketSettingsOpen && ticket.price > 0 && (
                  <ItemFeeSelector
                    compact
                    globalSettings={globalFeeSettings}
                    samplePrice={ticket.price}
                    label={`Biaya Admin Tiket "${ticket.name || "Umum"}"`}
                    value={{
                      fee_mode:
                        ticket.fee_mode === "custom" ? "custom" : "global",
                      fee_type:
                        ticket.fee_type === "percentage"
                          ? "percentage"
                          : "flat",
                      fee_value:
                        ticket.fee_value !== undefined &&
                        ticket.fee_value !== null
                          ? String(ticket.fee_value)
                          : "1000",
                    }}
                    onChange={(nextFee) =>
                      updateTicket(idx, {
                        fee_mode: nextFee.fee_mode,
                        fee_type:
                          nextFee.fee_mode === "custom"
                            ? nextFee.fee_type
                            : null,
                        fee_value:
                          nextFee.fee_mode === "custom"
                            ? Number(
                                String(nextFee.fee_value).replace(",", ".")
                              ) || 0
                            : null,
                      })
                    }
                  />
                )}
              </div>
              );
            })}
          </div>

          {ticketSettingsOpen && <button
            type="button"
            onClick={addTicket}
            className="w-full py-2.5 border border-dashed border-zinc-300 dark:border-zinc-700 text-xs text-text-secondary hover:text-text-primary hover:border-zinc-900 dark:hover:border-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 rounded-xl font-semibold flex justify-center items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Tambah Kategori Tiket</span>
          </button>}

        </section>

        <section className="space-y-4 border-t border-border-default pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" aria-expanded={openSections.publish}
              onClick={() => toggleOptionalSection("publish")}>Sebelum terbit</Button>
            <Button type="button" variant="ghost" onClick={checkPublication}>Periksa syarat terbit</Button>
          </div>
          {openSections.publish && <div className="space-y-4">
            <div id="ws-poster" tabIndex={-1} className="space-y-3 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50">
              <AdminImageUpload
                variant="banner"
                target="portfolio"
                cropAspect={4 / 3}
                cropAspectLabel="4:3 Landscape"
                maxSizeMB={STANDARD_IMAGE_MAX_SIZE_MB}
                label="Poster Acara (4:3)"
                value={registration.poster_url}
                onChange={(file) => patchReg({ poster_url: stageImage(registration.poster_url, file) })}
              />
              <div>
                <Label htmlFor="ws-poster-alt" className={FIELD_LABEL_CLASS}>Teks alternatif poster</Label>
                <Input id="ws-poster-alt" value={posterAlt} className={FIELD_INPUT_CLASS}
                  onChange={(event) => {
                    setPosterAltEdited(true);
                    patchReg({ poster_alt: event.target.value });
                  }} />
              </div>
            </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="ws-refund" className={FIELD_LABEL_CLASS}>
                      Kebijakan Batal & Refund
                    </Label>
                    <Input
                      id="ws-refund"
                      type="text"
                      value={registration.refund_policy}
                      onChange={(e) =>
                        patchReg({ refund_policy: e.target.value })
                      }
                      placeholder="Tiket berbayar yang sudah dibeli tidak dapat dibatalkan atau direfund."
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <Label htmlFor="ws-contact" className={FIELD_LABEL_CLASS}>
                      Nomor Telepon Bantuan
                    </Label>
                    <Input
                      id="ws-contact"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={registration.support_contact}
                      onChange={(e) =>
                        patchReg({ support_contact: e.target.value })
                      }
                      placeholder="+62 812 3456 7890"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                </div>
            {registration.delivery_mode === "online" && (
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold">Akses privat peserta</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="ws-meet-url" className={FIELD_LABEL_CLASS}>
                        Tautan Rapat (Zoom / Meet)
                      </Label>
                      <Input
                        id="ws-meet-url"
                        type="url"
                        value={registration.private_access.meeting_url || ""}
                        onChange={(e) =>
                          patchReg({
                            private_access: {
                              ...registration.private_access,
                              meeting_url: e.target.value,
                            },
                          })
                        }
                        placeholder="https://us02web.zoom.us/j/..."
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <Label htmlFor="ws-meet-note" className={FIELD_LABEL_CLASS}>
                        Passcode / Instruksi Masuk
                      </Label>
                      <Input
                        id="ws-meet-note"
                        type="text"
                        value={
                          registration.private_access.access_instructions || ""
                        }
                        onChange={(e) =>
                          patchReg({
                            private_access: {
                              ...registration.private_access,
                              access_instructions: e.target.value,
                            },
                          })
                        }
                        placeholder="Passcode atau catatan masuk ruang rapat"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                  </div>
              </fieldset>
            )}
          </div>}
        </section>

        <section className="space-y-4">
          <Button type="button" variant="outline" size="sm" aria-expanded={openSections.speakers}
            onClick={() => toggleOptionalSection("speakers")}>
            Pembicara ({registration.speakers.length})
          </Button>
          {openSections.speakers && <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              {mentors.length > 0 ? (
                <div className="w-full sm:w-56">
                  <Select
                    key={mentorPickerKey}
                    value=""
                    onValueChange={handleSelectMentor}
                  >
                    <SelectTrigger className="h-9 rounded-[10px] border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-3 text-xs font-semibold text-text-primary">
                      <SelectValue placeholder="+ Pilih dari Mentor" />
                    </SelectTrigger>
                    <SelectContent>
                      {mentors.map((m) => {
                        const added = registration.speakers.some(
                          (s) =>
                            s.name.trim().toLowerCase() ===
                            m.full_name.trim().toLowerCase()
                        );
                        return (
                          <SelectItem key={m.id} value={m.id}>
                            {m.full_name}
                            {m.occupation ? ` · ${m.occupation}` : ""}
                            {added ? " (Sudah)" : ""}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <p className="text-xs text-text-secondary">
                  Belum ada member dengan tag Mentor.
                </p>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={addExternalSpeaker}
                className="h-9 px-3.5 rounded-[10px] border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 hover:bg-bg-well text-xs font-semibold text-text-primary cursor-pointer shrink-0"
              >
                <UserPlus size={13} aria-hidden="true" />
                <span>Pembicara Luar</span>
              </Button>
            </div>

          {registration.speakers.length === 0 ? (
            <div className="py-6 px-4 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-900/30">
              <p className="text-xs text-text-secondary">
                {mentors.length > 0
                  ? "Belum ada pembicara. Pilih mentor atau tambahkan pembicara luar."
                  : "Untuk memilih mentor, tambahkan tag Mentor lewat menu Member."}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {registration.speakers.map((sp, idx) => {
                const isEditing = editingSpeakerIdx === idx || !sp.name.trim();
                const fromMentor =
                  Boolean(sp.name.trim()) && isMentorSpeaker(sp.name);

                return (
                  <div
                    key={idx}
                    className={`space-y-3 rounded-2xl border bg-zinc-50/90 p-4 dark:bg-zinc-900/60 ${
                      isEditing ? "border-zinc-900/40 dark:border-zinc-500" : "border-border-default"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default/60 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-text-primary">
                          {isEditing ? "Edit Pembicara" : "Pembicara"} #{idx + 1}
                        </span>
                        <span className="rounded-full bg-zinc-200/80 px-2 py-0.5 text-[10px] font-semibold text-text-secondary dark:bg-zinc-800">
                          {fromMentor ? "Mentor" : "Eksternal"}
                        </span>
                      </div>
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          {sp.name.trim() && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setEditingSpeakerIdx(null)}
                              className="h-7 px-3 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-[11px] font-semibold cursor-pointer"
                            >
                              <Check size={12} aria-hidden="true" />
                              <span>Selesai</span>
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeSpeaker(idx)}
                            className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingSpeakerIdx(idx)}
                          aria-label={`Edit pembicara ${sp.name}`}
                          className="h-7 cursor-pointer rounded-lg px-3 text-[11px] font-semibold"
                        >
                          <Pencil size={12} aria-hidden="true" />
                          Edit
                        </Button>
                      )}
                    </div>

                    <div className="flex flex-col items-start gap-5 sm:flex-row">
                      {isEditing ? (
                        <AdminImageUpload
                          variant="avatar"
                          target="avatar"
                          cropAspect={3 / 4}
                          cropAspectLabel="3:4 Portrait"
                          maxSizeMB={STANDARD_IMAGE_MAX_SIZE_MB}
                          value={sp.photo_url || ""}
                          onChange={(file) =>
                            updateSpeaker(idx, { photo_url: stageImage(sp.photo_url, file) })
                          }
                        />
                      ) : sp.photo_url ? (
                        <img
                          src={sp.photo_url}
                          alt={`Foto ${sp.name}`}
                          width={144}
                          height={192}
                          className="aspect-[3/4] w-32 shrink-0 rounded-2xl border-2 border-zinc-300 object-cover dark:border-zinc-700 sm:w-36"
                        />
                      ) : (
                        <div aria-hidden="true" className="flex aspect-[3/4] w-32 shrink-0 items-center justify-center rounded-2xl border-2 border-border-default bg-bg-well text-xl font-bold text-text-secondary sm:w-36">
                          {getInitials(sp.name)}
                        </div>
                      )}

                      <div className="w-full min-w-0 flex-1 space-y-3.5">
                        {([
                          { field: "name", label: "Nama Pembicara", placeholder: "Nama lengkap pembicara" },
                          { field: "role", label: "Peran / Jabatan", placeholder: "Contoh: MC / Content Creator" },
                        ] as const).map(({ field, label, placeholder }) => {
                          const id = `ws-speaker-${idx}-${field}`;
                          return (
                            <div key={field}>
                              {isEditing ? (
                                <>
                                  <Label htmlFor={id} className={FIELD_LABEL_CLASS}>
                                    {label}
                                  </Label>
                                  <Input
                                    id={id}
                                    type="text"
                                    value={sp[field]}
                                    onChange={(e) => updateSpeaker(idx, { [field]: e.target.value })}
                                    placeholder={placeholder}
                                    className={FIELD_INPUT_CLASS}
                                  />
                                </>
                              ) : (
                                <>
                                  <p className={FIELD_LABEL_CLASS}>{label}</p>
                                  <p className="min-h-10 rounded-[10px] border border-zinc-300/90 bg-white px-3 py-2.5 text-xs font-medium leading-relaxed text-text-primary [overflow-wrap:anywhere] dark:border-zinc-700 dark:bg-zinc-950/60">
                                    {sp[field] || "—"}
                                  </p>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>}
        </section>

        {/* Pengaturan Opsional Lainnya (Progressive Disclosure) */}
        <section className="space-y-4 pt-2 border-t border-border-default/70">
          <div>
            <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
              Pengaturan Tambahan (Opsional)
            </h3>
            <p className="text-[11px] text-text-muted mt-0.5">
              Klik hanya bagian yang ingin dilengkapi sekarang.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {optionalChips.filter((chip) => chip.key !== "access" || registration.delivery_mode === "offline").map((chip) => {
              const isOpen = openSections[chip.key];
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleOptionalSection(chip.key)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    isOpen
                      ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900 dark:border-white"
                      : "bg-white dark:bg-zinc-900/60 text-text-primary border-zinc-300 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-400"
                  }`}
                >
                  {isOpen ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#fff19c] dark:bg-zinc-900" />
                  ) : (
                    <Plus size={13} aria-hidden="true" />
                  )}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {/* Poin Manfaat */}
            {openSections.benefits && (
              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Poin Manfaat
                  </h4>
                  <button
                    type="button"
                    onClick={() => toggleOptionalSection("benefits")}
                    className="text-[11px] font-semibold text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                </div>
                <ul className="space-y-2">
                  {benefits.map((benefit, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-text-muted" />
                      <Input
                        aria-label={`Poin manfaat ${idx + 1}`}
                        value={benefit}
                        placeholder="Misalnya umpan balik dari mentor"
                        onChange={(e) => patchReg({
                          benefitsText: benefits.map((item, i) => i === idx ? e.target.value : item).join("\n"),
                        })}
                        className={FIELD_INPUT_CLASS}
                      />
                      {(benefit || benefits.length > 1) && (
                        <Button type="button" variant="ghost" size="icon" aria-label={`Hapus poin manfaat ${idx + 1}`}
                          onClick={() => patchReg({ benefitsText: benefits.filter((_, i) => i !== idx).join("\n") })}>
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
                <Button type="button" variant="outline" size="sm"
                  onClick={() => patchReg({ benefitsText: [...benefits, ""].join("\n") })}>
                  <Plus size={14} aria-hidden="true" /> Tambah Poin
                </Button>
              </div>
            )}

            {registration.delivery_mode === "offline" && openSections.access && (
              <div className="space-y-2">
                <Label id="ws-location-notes-label" className={FIELD_LABEL_CLASS}>Petunjuk lokasi</Label>
                  <WorkshopTextEditor
                    id="ws-location-notes"
                    labelId="ws-location-notes-label"
                    text={registration.location_instructions}
                    html={registration.options.workshop?.locationHtml}
                    onChange={(text, html) => patchReg({
                      location_instructions: text,
                      options: { ...registration.options, workshop: { ...registration.options.workshop, locationHtml: html } },
                    })}
                    placeholder="Contoh: Lantai 2 ruang auditorium, parkir tersedia di basement"
                  />
              </div>
            )}

            {/* Periode Pendaftaran */}
            {openSections.window && (
              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Periode Pendaftaran (WIB)
                  </h4>
                  <button
                    type="button"
                    onClick={() => toggleOptionalSection("window")}
                    className="text-[11px] font-semibold text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <RegistrationDateTime
                    id="ws-registration-opens"
                    label="Pendaftaran Dibuka"
                    value={registration.registration_opens_at}
                    onChange={(value) => patchReg({ registration_opens_at: value })}
                  />
                  <RegistrationDateTime
                    id="ws-registration-closes"
                    label="Pendaftaran Ditutup"
                    value={registration.registration_closes_at}
                    onChange={(value) => patchReg({ registration_closes_at: value })}
                  />
                </div>
              </div>
            )}

            {/* Fitur Operasional */}
            {openSections.operations && (
              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Fitur Operasional Tambahan
                  </h4>
                  <button
                    type="button"
                    onClick={() => toggleOptionalSection("operations")}
                    className="text-[11px] font-semibold text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {OPERATIONAL_OPTIONS.map(({ key, label }) => {
                    const checked = Boolean(registration.options[key]);
                    return (
                      <label
                        key={key}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer select-none transition-colors ${
                          checked
                            ? "border-zinc-900 dark:border-zinc-300 bg-bg-card text-text-primary"
                            : "border-zinc-200 dark:border-zinc-800 bg-bg-card/70 text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(val) =>
                            patchReg({
                              options: {
                                ...registration.options,
                                [key]: Boolean(val),
                              },
                            })
                          }
                          className="cursor-pointer"
                        />
                        <span>{label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <details className="space-y-3">
            <summary className="cursor-pointer text-xs font-semibold">Membership peserta</summary>
          {/* Membership Switch Card */}
          <div
            className={`flex items-center justify-between gap-4 p-4 rounded-2xl border transition-colors ${
              registration.includes_membership
                ? "bg-[#fff19c]/25 border-amber-400/60 dark:bg-[#A3E85A]/10 dark:border-[#A3E85A]/30"
                : "bg-zinc-50/80 dark:bg-zinc-900/40 border-zinc-200/90 dark:border-zinc-800"
            }`}
          >
            <div className="space-y-0.5">
              <Label
                htmlFor="ws-membership-switch"
                className="text-xs font-bold text-text-primary cursor-pointer"
              >
                Termasuk membership Panggung Kreator
              </Label>
              <p className="text-[11px] text-text-secondary">
                Peserta non-member otomatis menjadi member setelah pendaftaran terkonfirmasi.
              </p>
            </div>
            <Switch
              id="ws-membership-switch"
              checked={registration.includes_membership}
              onCheckedChange={(checked) =>
                patchReg({ includes_membership: checked })
              }
              className="cursor-pointer shrink-0"
            />
          </div>
          </details>
        </section>

        {/* Action Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 border-t border-border-default">
          <p className="text-[11px] text-text-muted">
            {mode === "create"
              ? "Disimpan sebagai draf terlebih dahulu sampai Anda menerbitkannya."
              : "Perubahan langsung tersimpan pada kelas ini."}
          </p>

          <div className="flex items-center gap-3">
            <Link
              href={backHref}
              className="flex-1 sm:flex-initial sm:w-32 h-10 rounded-[10px] border border-zinc-300 dark:border-zinc-700 bg-bg-well/60 hover:bg-bg-well text-xs font-bold text-text-secondary hover:text-text-primary transition-colors flex items-center justify-center"
            >
              Batal
            </Link>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 sm:flex-initial sm:w-44 h-10 rounded-[10px] bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-[#A3E85A] dark:text-zinc-950 dark:hover:bg-[#A3E85A]/90 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>
                  {mode === "create" ? "Simpan Draf" : "Simpan Perubahan"}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Preview Modal (mirroring the reference event layout) */}
      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Pratinjau Halaman Acara"
        subtitle={effectiveSlug ? `/acara/${effectiveSlug}` : "Draf Workshop"}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-5 pb-2">
          <div className="inline-flex p-1 rounded-[10px] bg-zinc-100 dark:bg-zinc-900 border border-border-default">
            {(
              [
                ["guest", "Tampilan Tamu"],
                ["member", "Tampilan Member"],
              ] as const
            ).map(([role, label]) => (
              <button
                key={role}
                type="button"
                onClick={() => setPreviewRole(role)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer ${
                  previewRole === role
                    ? "bg-white dark:bg-zinc-800 text-text-primary border border-border-default/60"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {registration.poster_url && (
            <div className="rounded-2xl border border-border-default overflow-hidden aspect-[4/3] bg-bg-well">
              <img
                src={registration.poster_url}
                alt={registration.poster_alt || title || "Poster workshop"}
                width={1600}
                height={1200}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Badges + Title + Summary */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-bg-well border border-border-default text-[11px] font-semibold text-text-primary">
                {registration.delivery_mode === "online" ? "Online" : "Offline"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-bg-well border border-border-default text-[11px] font-medium text-text-secondary">
                {PROGRAM_TYPE_LABELS[eventType] || "Workshop"}
              </span>
            </div>

            <h3 className="text-xl font-bold tracking-tight text-text-primary">
              {title || "Judul Workshop Belum Diisi"}
            </h3>

            {registration.summary && (
              <WorkshopFormattedText text={registration.summary} html={registration.options.workshop?.summaryHtml}
                className="text-xs sm:text-sm text-text-secondary leading-relaxed" />
            )}
          </div>

          {/* 2-Box Date & Location Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 rounded-2xl border border-border-default divide-y sm:divide-y-0 sm:divide-x divide-border-default bg-bg-well/30">
            <div className="p-3.5 flex items-start gap-2.5">
              <Calendar size={15} className="text-text-muted mt-0.5 shrink-0" />
              <div className="text-xs tabular-nums">
                <span className="text-[11px] text-text-muted block">
                  Tanggal & Waktu
                </span>
                <p className="font-bold text-text-primary mt-0.5">
                  {formattedDatePreview}
                </p>
                <p className="text-text-secondary">
                  {startTime || "--:--"}
                  {endTime ? ` - ${endTime}` : ""} WIB
                </p>
              </div>
            </div>
            <div className="p-3.5 flex items-start gap-2.5">
              <MapPin size={15} className="text-text-muted mt-0.5 shrink-0" />
              <div className="text-xs">
                <span className="text-[11px] text-text-muted block">Lokasi</span>
                <p className="font-bold text-text-primary mt-0.5">
                  {location ||
                    (registration.delivery_mode === "online"
                      ? "Platform TBA"
                      : "Lokasi TBA")}
                </p>
                {registration.delivery_mode === "online" ? (
                  <p className="text-[11px] text-text-secondary">Tautan akses dibagikan setelah pendaftaran.</p>
                ) : (
                  <WorkshopFormattedText text={registration.location_instructions || "Acara tatap muka"}
                    html={registration.options.workshop?.locationHtml} className="text-[11px] text-text-secondary" />
                )}
                {mapsUrl && (
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex font-semibold underline underline-offset-4">
                    Buka di Google Maps
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* About this event */}
          {registration.full_description &&
            registration.full_description.trim() !== registration.summary.trim() && (
            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-text-primary">
                Tentang Acara
              </h4>
              <WorkshopFormattedText text={registration.full_description} html={registration.options.workshop?.descriptionHtml}
                className="text-xs text-text-secondary leading-relaxed" />
            </div>
          )}

          {/* Speakers 2-col grid */}
          {registration.speakers.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-text-primary">
                  Pembicara
                </h4>
                <span className="px-2 py-0.5 rounded-md bg-bg-well text-[11px] font-bold text-text-secondary tabular-nums">
                  {registration.speakers.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {registration.speakers.map((sp, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl border border-border-default bg-bg-card space-y-2.5"
                  >
                    {sp.photo_url ? (
                      <img
                        src={sp.photo_url}
                        alt={sp.name || "Pembicara"}
                        width={48}
                        height={48}
                        className="w-12 h-12 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#EEF0FF] dark:bg-zinc-800 text-[#4338CA] dark:text-[#fff19c] flex items-center justify-center text-sm font-bold">
                        {getInitials(sp.name || "P")}
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-bold text-text-primary">
                        {sp.name || "Pembicara"}
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        {sp.role || "-"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tickets */}
          <div className="space-y-2.5 p-4 rounded-2xl border border-border-default bg-bg-well/30">
            <h4 className="text-sm font-bold text-text-primary">Tiket</h4>
            {registration.ticket_types.map((t, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-xl border border-border-default bg-bg-card text-xs"
              >
                <div>
                  <p className="font-semibold text-text-primary">
                    {t.name || "Umum"}
                  </p>
                  <p className="text-[11px] text-text-muted tabular-nums">
                    Kuota: {t.quota} · {t.audience}
                  </p>
                </div>
                <p className="font-bold text-text-primary tabular-nums">
                  {t.price === 0 ? "Gratis" : formatRupiahDisplay(t.price)}
                </p>
              </div>
            ))}

            {registration.includes_membership && (
              <div className="p-3 rounded-xl bg-[#EDFFF4] dark:bg-emerald-950/40 text-[#15803D] dark:text-emerald-300 text-xs">
                <strong>Termasuk membership:</strong>{" "}
                {previewRole === "guest"
                  ? "Peserta non-member otomatis menjadi member Panggung Kreator setelah konfirmasi."
                  : "Akun member Anda sudah aktif."}
              </div>
            )}

            {registration.refund_policy && (
              <div className="p-3 rounded-xl bg-[#FFFDF5] dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/50 text-amber-900 dark:text-amber-300 text-[11px] flex items-start gap-2">
                <Info size={13} className="shrink-0 mt-0.5" />
                <span>{registration.refund_policy}</span>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </form>
  );
}
