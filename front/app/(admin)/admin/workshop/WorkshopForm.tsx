"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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
import { WorkshopTicket } from "@/components/WorkshopTicket";
import { WorkshopTextEditor } from "./WorkshopTextEditor";
import { WorkshopMapPicker } from "./WorkshopMapPicker";
import {
  DEFAULT_LOCATION_TBD_TEXT,
  LOCATION_TBD_PRESETS,
  UNLIMITED_QUOTA_SENTINEL,
  formatTicketInput,
  googleMapsUrl,
  mergeWorkshopText,
  workshopExcerpt,
  type WorkshopCoordinates,
  type WorkshopPaymentMode,
} from "@/lib/events/workshop-details";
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
  publishTicketedEventAction,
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
  formatWibSchedule,
  generateEventSlug,
  getTicketPriceError,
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
  publishIntent?: boolean;
  initialMissingField?: string | null;
  initialMissingMessage?: string | null;
  initialFieldErrors?: Record<string, string>;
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
  "h-11 rounded-[10px] border-zinc-300/90 bg-white px-3.5 text-sm font-medium text-zinc-950 placeholder:text-zinc-400 focus-visible:border-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-950/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus-visible:border-white dark:focus-visible:ring-white/20";

const FIELD_LABEL_CLASS =
  "mb-2 block text-xs font-semibold text-zinc-800 dark:text-zinc-200";

const SECTION_BADGE_CLASS =
  "flex size-6 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white tabular-nums dark:bg-white dark:text-zinc-950";

const BLACK_BUTTON_CLASS =
  "cursor-pointer border-zinc-950 bg-zinc-950 text-white hover:border-zinc-800 hover:bg-zinc-800 hover:text-white focus-visible:ring-zinc-950/30 dark:border-white dark:bg-white dark:text-zinc-950 dark:hover:border-zinc-200 dark:hover:bg-zinc-200 dark:hover:text-zinc-950 dark:focus-visible:ring-white/30";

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
  publishIntent = false,
  initialMissingField = null,
  initialMissingMessage = null,
  initialFieldErrors = {},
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
  const initialWorkshopOpts = (
    initialSettings?.options as
      | {
          workshop?: {
            unlimitedQuota?: boolean;
            noSpeaker?: boolean;
            paymentMode?: WorkshopPaymentMode;
            priceTbd?: boolean;
            manualContactName?: string | null;
            manualContactWhatsapp?: string | null;
          };
        }
      | null
      | undefined
  )?.workshop;
  const initialUnlimitedQuota = Boolean(initialWorkshopOpts?.unlimitedQuota);

  const [location, setLocation] = useState(initialEvent?.location || "");
  const [capacity, setCapacity] = useState<number>(
    mode === "edit" && !initialUnlimitedQuota ? initialEvent?.capacity || 0 : 0
  );
  const [paymentMode, setPaymentMode] = useState<WorkshopPaymentMode>(
    initialWorkshopOpts?.paymentMode === "manual" ? "manual" : "mayar"
  );
  const [noSpeaker, setNoSpeaker] = useState<boolean>(
    Boolean(initialWorkshopOpts?.noSpeaker)
  );
  const [manualContactName, setManualContactName] = useState(
    initialWorkshopOpts?.manualContactName || ""
  );
  const [manualContactWhatsapp, setManualContactWhatsapp] = useState(
    initialWorkshopOpts?.manualContactWhatsapp || ""
  );
  const [priceTbd, setPriceTbd] = useState<boolean>(
    Boolean(initialWorkshopOpts?.priceTbd)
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
      ticket_types: initialUnlimitedQuota
        ? base.ticket_types.map((t) => ({ ...t, quota: 0 }))
        : base.ticket_types,
    };
  });
  const posterAlt = title.trim() || registration.poster_alt || "";
  const [ticketSettingsOpen, setTicketSettingsOpen] = useState(() =>
    registration.ticket_types.length > 1 || registration.ticket_types.some((ticket) =>
      ticket.name !== "Umum" || ticket.audience !== "public"
    )
  );
  const separateCapacity = registration.ticket_types.length !== 1 ||
    (mode === "edit" && (initialTicketTypes?.length ?? 0) > 0 &&
      initialEvent?.capacity !== initialTicketTypes?.[0]?.quota) ||
    registration.ticket_types[0]?.quota !== capacity;
  const description = mergeWorkshopText(registration.summary, registration.full_description, registration.options.workshop);
  const descriptionText = description.text || (!registration.options.workshop?.singleDescription ? initialEvent?.description || "" : "");

  const storedCoordinates = registration.options.workshop?.coordinates;
  const [locationTbd, setLocationTbd] = useState(
    () =>
      registration.delivery_mode === "offline" &&
      Boolean(registration.options.workshop?.locationTbd)
  );
  const previousVenueRef = useRef<string>(
    registration.options.workshop?.locationTbd ? "" : initialEvent?.location || ""
  );
  const [includeMaps, setIncludeMaps] = useState(
    () =>
      registration.delivery_mode === "offline" &&
      !registration.options.workshop?.locationTbd &&
      Boolean(googleMapsUrl(storedCoordinates))
  );
  const [mapPoint, setMapPoint] = useState<WorkshopCoordinates | null>(
    () => googleMapsUrl(storedCoordinates) ? storedCoordinates ?? null : null
  );
  const coordinates =
    includeMaps && !locationTbd && registration.delivery_mode === "offline"
      ? mapPoint
      : null;
  const mapsUrl = googleMapsUrl(coordinates);

  const handleToggleLocationTbd = (checked: boolean) => {
    setLocationTbd(checked);
    setIsVenueDropdownOpen(false);
    if (checked) {
      const current = location.trim();
      const isPreset = LOCATION_TBD_PRESETS.some(
        (preset) => preset.toLowerCase() === current.toLowerCase()
      );
      if (current && !isPreset) {
        previousVenueRef.current = location;
      }
      if (!current || !isPreset) {
        setLocation(DEFAULT_LOCATION_TBD_TEXT);
      }
    } else {
      setLocation(previousVenueRef.current || "");
    }
  };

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
  const [previewMode, setPreviewMode] = useState<"ticket" | "poster">("ticket");
  const [previewCategory, setPreviewCategory] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const draftImages = useRef(new Map<string, File>());

  useEffect(() => {
    const drafts = draftImages.current;
    return () => {
      for (const url of drafts.keys()) URL.revokeObjectURL(url);
      drafts.clear();
    };
  }, []);
  const [error, setError] = useState(initialMissingMessage || "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>(
    () => initialFieldErrors
  );

  const clearFieldError = (...fields: string[]) => {
    setFieldErrors((prev) => {
      if (!fields.some((f) => prev[f])) return prev;
      const next = { ...prev };
      for (const f of fields) delete next[f];
      return next;
    });
  };

  const renderFieldError = (...fields: string[]) => {
    const msg = fields.map((f) => fieldErrors[f]).find(Boolean);
    if (!msg) return null;
    return (
      <p
        role="alert"
        className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400"
      >
        <AlertTriangle size={13} className="shrink-0" aria-hidden="true" />
        <span>{msg}</span>
      </p>
    );
  };

  const hasFieldError = (...fields: string[]) =>
    fields.some((f) => Boolean(fieldErrors[f]));

  const focusMissingPublishField = (field: string) => {
    if (field === "registration_opens_at" || field === "registration_closes_at") {
      setOpenSections((prev) => ({ ...prev, window: true }));
    }
    const targetMap: Record<string, { id: string; selector?: string }> = {
      poster_url: { id: "ws-poster", selector: "button" },
      poster_alt: { id: "ws-poster", selector: "button" },
      title: { id: "ws-title" },
      slug: { id: "ws-title" },
      summary: { id: "ws-description", selector: "[contenteditable='true']" },
      full_description: { id: "ws-description", selector: "[contenteditable='true']" },
      event_date: { id: "ws-event-date", selector: "button" },
      start_time: { id: "ws-start-time", selector: "button" },
      end_time: { id: "ws-end-time", selector: "button" },
      location: { id: "ws-location" },
      support_contact: { id: "ws-contact" },
      private_access: { id: "ws-meet-url" },
      registration_opens_at: { id: "ws-registration-opens", selector: "button" },
      registration_closes_at: { id: "ws-registration-closes", selector: "button" },
      ticket_types: { id: "ws-price-0" },
      capacity: { id: "ws-quota-0" },
    };
    const match = targetMap[field];
    if (!match) return;
    setTimeout(() => {
      const container = document.getElementById(match.id);
      if (!container) return;
      container.scrollIntoView({ behavior: "smooth", block: "center" });
      const fieldEl = match.selector
        ? container.querySelector<HTMLElement>(match.selector)
        : container;
      (fieldEl ?? container).focus({ preventScroll: true });
    }, 120);
  };

  useEffect(() => {
    if (initialMissingField) {
      focusMissingPublishField(initialMissingField);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMissingField]);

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
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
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
  const isUnlimitedQuota =
    totalTicketQuota === 0 && (!capacity || capacity <= 0);
  const minTicketPrice = useMemo(() => {
    const validPrices = registration.ticket_types
      .map((t) => Number(t.price))
      .filter((p) => Number.isFinite(p) && p >= 0);
    if (validPrices.length === 0) return 0;
    return Math.min(...validPrices);
  }, [registration.ticket_types]);
  const quotaExceeded = !isUnlimitedQuota && capacity > 0 && totalTicketQuota > capacity;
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

  const closePreview = (editPoster = false) => {
    setPreviewOpen(false);
    focusField(editPoster ? "ws-poster" : "ws-preview", editPoster ? "button" : undefined);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError("");

    const effectivePriceTbd = paymentMode === "manual" && priceTbd;

    if (!effectivePriceTbd) {
      const invalidPrice = registration.ticket_types.findIndex((ticket) => getTicketPriceError(ticket, globalFeeSettings));
      if (invalidPrice >= 0) {
        setError(`Periksa harga tiket kategori #${invalidPrice + 1}.`);
        document.getElementById(`ws-price-${invalidPrice}`)?.focus();
        return;
      }

      if (paymentMode === "mayar") {
        const zeroPriceIdx = registration.ticket_types.findIndex(
          (ticket) => !Number.isFinite(ticket.price) || ticket.price <= 0
        );
        if (zeroPriceIdx >= 0) {
          setError("Masukkan harga tiket terlebih dahulu untuk pembayaran otomatis via Mayar.");
          document.getElementById(`ws-price-${zeroPriceIdx}`)?.focus();
          return;
        }
      }
    }

    if (!title.trim() || !eventDate || !startTime || !location.trim()) {
      setError("Lengkapi judul, tanggal, jam mulai, dan lokasi atau platform.");
      return;
    }

    if (!isUnlimitedQuota) {
      if (capacity < 1) {
        setError("Kapasitas kursi minimal 1, atau kosongkan semua kuota untuk tanpa batas.");
        return;
      }

      const hasZeroQuotaTicket = registration.ticket_types.some(
        (t) => (Number(t.quota) || 0) < 1
      );
      if (hasZeroQuotaTicket) {
        setError("Kuota setiap kategori tiket minimal 1, atau kosongkan semua untuk tanpa batas.");
        return;
      }

      if (totalTicketQuota > capacity) {
        setError(
          `Total kuota tiket (${totalTicketQuota}) tidak boleh melebihi kapasitas acara (${capacity}).`
        );
        return;
      }
    }

    if (paymentMode === "manual") {
      if (!manualContactName.trim()) {
        setError("Isi nama penanggung jawab WhatsApp untuk pembayaran manual.");
        focusField("ws-manual-wa-name");
        return;
      }
      const waDigits = manualContactWhatsapp.replace(/\D/g, "").length;
      if (
        !manualContactWhatsapp.trim() ||
        !/^\+?[\d\s()-]+$/.test(manualContactWhatsapp.trim()) ||
        waDigits < 7 ||
        waDigits > 15
      ) {
        setError("Isi nomor WhatsApp penanggung jawab yang valid, misalnya 087823239575.");
        focusField("ws-manual-wa-phone");
        return;
      }
    }

    if (registration.delivery_mode === "offline" && !locationTbd && includeMaps && !mapsUrl) {
      setError("Cari dan pilih titik lokasi Google Maps terlebih dahulu.");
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
      focusField("ws-contact");
      return;
    }

    setIsSubmitting(true);
    try {
      const regPayload = registrationPayload();
      const effectiveLocationTbd =
        registration.delivery_mode === "offline" && locationTbd;
      const effectiveCapacity = isUnlimitedQuota
        ? UNLIMITED_QUOTA_SENTINEL
        : capacity;
      if (isUnlimitedQuota) {
        regPayload.ticket_types = regPayload.ticket_types.map((t) => ({
          ...t,
          quota: UNLIMITED_QUOTA_SENTINEL,
        }));
      }
      if (effectivePriceTbd) {
        regPayload.ticket_types = regPayload.ticket_types.map((t) => ({
          ...t,
          price: 0,
        }));
      }
      if (noSpeaker) {
        regPayload.speakers = [];
      }
      regPayload.options = {
        ...regPayload.options,
        workshop: {
          ...registration.options.workshop,
          coordinates,
          locationTbd: effectiveLocationTbd,
          unlimitedQuota: isUnlimitedQuota,
          noSpeaker,
          paymentMode,
          priceTbd: effectivePriceTbd,
          manualContactName:
            paymentMode === "manual" ? manualContactName.trim() : null,
          manualContactWhatsapp:
            paymentMode === "manual" ? manualContactWhatsapp.trim() : null,
        },
      };

      const drafts = new Map(draftImages.current);
      await saveWithWorkshopImages(createClient(), regPayload, drafts, async (images) => {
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
          capacity: effectiveCapacity,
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

      if (mode === "create") {
        toast.success("Draf workshop berhasil disimpan.");
        router.push("/admin/workshop");
      } else if (publishIntent && initialEvent) {
        const pubRes = await publishTicketedEventAction(initialEvent.id);
        if (!pubRes.success) {
          const errs =
            "validationErrors" in pubRes && Array.isArray(pubRes.validationErrors)
              ? pubRes.validationErrors
              : [];
          const nextMap: Record<string, string> = {};
          for (const item of errs) {
            if (item?.field && item?.message && !nextMap[item.field]) {
              nextMap[item.field] = item.message;
            }
          }
          setFieldErrors(nextMap);
          const nextMissing = errs[0] || null;
          const pubMsg = pubRes.error || "Masih ada kolom wajib yang belum lengkap.";
          setError(pubMsg);
          toast.error(pubMsg);
          if (nextMissing) {
            focusMissingPublishField(nextMissing.field);
          }
          setIsSubmitting(false);
          return;
        }
        setFieldErrors({});
        toast.success("Workshop berhasil diterbitkan ke /acara!");
        router.push("/admin/workshop");
      } else {
        toast.success("Perubahan workshop berhasil disimpan.");
        router.push("/admin/workshop");
        router.refresh();
      }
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

  const optionalChips: { key: OptionalSectionKey; label: string }[] = [
    { key: "benefits", label: "Poin Manfaat" },
    { key: "access", label: "Petunjuk lokasi" },
    { key: "window", label: "Periode Pendaftaran" },
    { key: "operations", label: "Fitur Operasional" },
  ];

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-5 pb-20">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={backHref}
            aria-label="Kembali ke daftar workshop"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-zinc-200/90 bg-white text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white dark:focus-visible:outline-white"
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-white">
              {mode === "create"
                ? "Buat Workshop / Kelas Baru"
                : "Edit Workshop / Kelas"}
            </h1>
          </div>
        </div>

        <Button
          type="button"
          id="ws-preview"
          onClick={() => {
            if (!registration.ticket_types[previewCategory]) setPreviewCategory(0);
            setPreviewOpen(true);
            focusField(`ws-preview-${previewMode}`);
          }}
          className={`h-10 shrink-0 rounded-full px-4 text-xs font-semibold ${BLACK_BUTTON_CLASS}`}
        >
          <Eye size={14} aria-hidden="true" />
          <span>Pratinjau</span>
        </Button>
      </div>

      {/* Live Summary Bar (Monochrome) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3.5 text-white sm:px-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white px-3 py-0.5 text-[11px] font-bold tracking-tight text-zinc-950">
            {mode === "create"
              ? "Draf Baru"
              : initialEvent?.is_published
                ? "Terbit"
                : "Mode Edit"}
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200">
            {registration.delivery_mode === "online" ? "Online" : "Offline"}
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
            {PROGRAM_TYPE_LABELS[eventType] || "Workshop"}
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
            {paymentMode === "manual" ? "Bayar Manual (WA)" : "Bayar Mayar"}
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs tabular-nums">
          <div>
            <span className="mr-1.5 text-zinc-400">
              {paymentMode === "manual" && priceTbd ? "Harga:" : "Harga mulai:"}
            </span>
            <span className="font-bold text-white">
              {paymentMode === "manual" && priceTbd
                ? "Belum ditentukan"
                : minTicketPrice === 0
                  ? "Gratis"
                  : formatRupiahDisplay(minTicketPrice)}
            </span>
          </div>
          <div className="h-3.5 w-px bg-zinc-800" aria-hidden="true" />
          <div>
            <span className="mr-1.5 text-zinc-400">Kuota:</span>
            <span
              className={
                quotaExceeded ? "font-bold text-red-400" : "font-bold text-white"
              }
            >
              {isUnlimitedQuota ? "Tanpa batas" : `${totalTicketQuota} / ${capacity} kursi`}
            </span>
          </div>
        </div>
      </div>

      {/* Main Monochrome Form Surface */}
      <div className="space-y-8 rounded-2xl border border-zinc-200/90 bg-white p-4 text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:rounded-3xl sm:p-8 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50">
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-[#FFF0F0] p-3.5 text-xs font-medium text-[#DC2626] dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Judul, Ringkasan & Poster */}
        <section className="space-y-5">
          <div className="flex items-center gap-2.5 border-b border-zinc-200/90 pb-3 dark:border-zinc-800">
            <span className={SECTION_BADGE_CLASS} aria-hidden="true">1</span>
            <h2 className="text-sm font-bold tracking-tight text-zinc-950 sm:text-base dark:text-white">
              Judul, Ringkasan & Poster
            </h2>
          </div>

          <div
            id="ws-poster"
            tabIndex={-1}
            className={`rounded-2xl border p-4 sm:p-5 ${
              hasFieldError("poster_url", "poster_alt")
                ? "border-red-500 bg-red-50/40 ring-2 ring-red-500/15 dark:border-red-500 dark:bg-red-950/20"
                : "border-zinc-200/90 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-900/50"
            }`}
          >
            <AdminImageUpload
              variant="banner"
              target="portfolio"
              cropAspect={4}
              cropAspectLabel="4:1 Banner (2000 × 500 px)"
              outputSize={{ width: 2000, height: 500 }}
              maxSizeMB={STANDARD_IMAGE_MAX_SIZE_MB}
              label="Poster Acara (4:1 · 2000 × 500 px · Opsional)"
              value={registration.poster_url}
              onChange={(file) => {
                clearFieldError("poster_url", "poster_alt");
                patchReg({ poster_url: stageImage(registration.poster_url, file) });
              }}
            />
            {renderFieldError("poster_url", "poster_alt")}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <span id="ws-delivery-mode-label" className={FIELD_LABEL_CLASS}>
                Moda Pelaksanaan <span className="text-red-500">*</span>
              </span>
              <div
                id="ws-delivery-mode"
                role="group"
                aria-labelledby="ws-delivery-mode-label"
                className="grid h-11 grid-cols-2 gap-1 rounded-xl border border-zinc-200/90 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {(["offline", "online"] as const).map((m) => {
                  const active = registration.delivery_mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={active}
                      onClick={() => patchReg({ delivery_mode: m })}
                      className={`flex h-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-white ${
                        active
                          ? "bg-zinc-950 text-white shadow-xs dark:bg-white dark:text-zinc-950"
                          : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-white dark:bg-zinc-950"
                        />
                      )}
                      <span>{m === "offline" ? "Offline" : "Online"}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-7">
              <Label htmlFor="ws-program-type" className={FIELD_LABEL_CLASS}>
                Jenis Program <span className="text-red-500">*</span>
              </Label>
              <Select value={eventType} onValueChange={setEventType}>
                <SelectTrigger id="ws-program-type" className={`w-full ${FIELD_INPUT_CLASS}`}>
                  <SelectValue placeholder="Pilih jenis program" />
                </SelectTrigger>
                <SelectContent>
                  {!PROGRAM_TYPE_LABELS[eventType] && (
                    <SelectItem value={eventType}>{eventType}</SelectItem>
                  )}
                  {Object.entries(PROGRAM_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              aria-invalid={hasFieldError("title", "slug")}
              value={title}
              onChange={(e) => {
                clearFieldError("title", "slug");
                setTitle(e.target.value);
              }}
              placeholder="Contoh: Workshop Public Speaking & Storytelling"
              className={`${FIELD_INPUT_CLASS} ${
                hasFieldError("title", "slug") ? "border-red-500 ring-2 ring-red-500/15" : ""
              }`}
            />
            {renderFieldError("title", "slug")}
            {effectiveSlug && (
              <p className="mt-1.5 truncate font-mono text-[11px] text-text-muted">
                /acara/{effectiveSlug}
              </p>
            )}
          </div>

          <div>
            <Label id="ws-description-label" className={FIELD_LABEL_CLASS}>
              Deskripsi Workshop
            </Label>
            <div
              className={
                hasFieldError("summary", "full_description")
                  ? "rounded-xl ring-2 ring-red-500/40"
                  : ""
              }
            >
              <WorkshopTextEditor
                id="ws-description"
                labelId="ws-description-label"
                text={descriptionText}
                html={description.html}
                onChange={(text, html) => {
                  clearFieldError("summary", "full_description");
                  updateDescription(text, html);
                }}
                placeholder="Tulis topik, manfaat, dan kegiatan selama workshop."
              />
            </div>
            {renderFieldError("summary", "full_description")}
            <p className="mt-1.5 text-xs text-text-muted">
              Ketik <kbd>-</kbd> untuk poin, <kbd>1.</kbd> untuk nomor, atau <kbd>##</kbd> untuk subjudul, lalu tekan spasi.
            </p>
          </div>
        </section>

        {/* 2. Jadwal & Lokasi (Stacked Display Block) */}
        <section className="space-y-4 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
          <div className="flex items-center gap-2.5 border-b border-zinc-200/90 pb-3 dark:border-zinc-800">
            <span className={SECTION_BADGE_CLASS} aria-hidden="true">2</span>
            <h2 className="text-sm font-bold tracking-tight text-zinc-950 sm:text-base dark:text-white">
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
                  <DatePicker
                    value={eventDate}
                    onChange={(v) => {
                      clearFieldError("event_date");
                      setEventDate(v);
                    }}
                  />
                  {renderFieldError("event_date")}
                </div>
                <div id="ws-start-time">
                  <Label className={FIELD_LABEL_CLASS}>
                    Jam Mulai <span className="text-red-500">*</span>
                  </Label>
                  <TimePicker
                    value={startTime}
                    onChange={(v) => {
                      clearFieldError("start_time");
                      setStartTime(v);
                    }}
                  />
                  {renderFieldError("start_time")}
                </div>
                <div id="ws-end-time">
                  <Label className={FIELD_LABEL_CLASS}>Jam Selesai</Label>
                  <TimePicker
                    value={endTime}
                    onChange={(v) => {
                      clearFieldError("end_time");
                      setEndTime(v);
                    }}
                  />
                  {renderFieldError("end_time")}
                </div>
              </div>
            </div>

            {/* Block 2: Lokasi / Platform */}
            <div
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
                    {locationTbd ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-200/80 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                        <span>Lokasi Menyusul (TBA)</span>
                      </span>
                    ) : matchedVenue ? (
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

              {registration.delivery_mode === "offline" && (
                <div
                  className={`flex items-center justify-between gap-4 rounded-xl border px-3.5 py-3 transition-colors ${
                    locationTbd
                      ? "border-zinc-950 bg-white dark:border-white dark:bg-zinc-950"
                      : "border-zinc-200/90 bg-white/80 dark:border-zinc-800 dark:bg-zinc-950/60"
                  }`}
                >
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="ws-location-tbd"
                      className="cursor-pointer text-xs font-bold text-zinc-950 dark:text-zinc-50"
                    >
                      Lokasi belum ditentukan (TBA)
                    </Label>
                    <p
                      id="ws-location-tbd-help"
                      className="text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400"
                    >
                      Aktifkan jika venue belum pasti. Teks ini tidak akan disimpan ke database venue.
                    </p>
                  </div>
                  <Switch
                    id="ws-location-tbd"
                    aria-describedby="ws-location-tbd-help"
                    checked={locationTbd}
                    onCheckedChange={handleToggleLocationTbd}
                    className="shrink-0 cursor-pointer data-checked:bg-zinc-950 data-unchecked:bg-zinc-400 dark:data-checked:bg-white dark:data-unchecked:bg-zinc-600"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="ws-location" className={FIELD_LABEL_CLASS}>
                  {registration.delivery_mode === "online"
                    ? "Nama Platform Publik"
                    : locationTbd
                      ? "Keterangan Lokasi untuk Peserta"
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
                ) : locationTbd ? (
                  <div className="space-y-2.5">
                    <Input
                      id="ws-location"
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder={DEFAULT_LOCATION_TBD_TEXT}
                      className={FIELD_INPUT_CLASS}
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {LOCATION_TBD_PRESETS.map((preset) => {
                        const active =
                          location.trim().toLowerCase() === preset.toLowerCase();
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setLocation(preset)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                                : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-950 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-white dark:hover:text-white"
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div ref={venueContainerRef} onKeyDown={(event) => {
                    if (event.key === "Escape") setIsVenueDropdownOpen(false);
                  }}>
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
                      <div className="mt-2 bg-bg-card border border-border-default rounded-2xl overflow-hidden">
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
                    ? "Nama platform tampil publik; tautan rapat di bawah hanya dibagikan privat ke peserta terkonfirmasi."
                    : locationTbd
                      ? "Teks ini tampil di halaman acara dan tiket peserta sampai Anda memperbarui lokasi finalnya."
                      : "Pilih dari database venue atau ketik nama lokasi baru secara manual."}
                </p>
                {renderFieldError("location")}
              </div>
              {registration.delivery_mode === "online" && (
                <div
                  className={`grid grid-cols-1 gap-3 border-t pt-3 sm:grid-cols-2 ${
                    hasFieldError("private_access")
                      ? "rounded-xl border-red-400 bg-red-50/40 p-3 dark:border-red-700 dark:bg-red-950/20"
                      : "border-border-default"
                  }`}
                >
                  <div>
                    <Label htmlFor="ws-meet-url" className={FIELD_LABEL_CLASS}>
                      Tautan Rapat (Zoom / Meet)
                    </Label>
                    <Input
                      id="ws-meet-url"
                      type="url"
                      value={registration.private_access.meeting_url || ""}
                      onChange={(e) => {
                        clearFieldError("private_access");
                        patchReg({
                          private_access: {
                            ...registration.private_access,
                            meeting_url: e.target.value,
                          },
                        });
                      }}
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
                      value={registration.private_access.access_instructions || ""}
                      onChange={(e) => {
                        clearFieldError("private_access");
                        patchReg({
                          private_access: {
                            ...registration.private_access,
                            access_instructions: e.target.value,
                          },
                        });
                      }}
                      placeholder="Passcode atau catatan masuk ruang rapat"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                  {hasFieldError("private_access") && (
                    <div className="sm:col-span-2">
                      {renderFieldError("private_access")}
                    </div>
                  )}
                </div>
              )}
              {registration.delivery_mode === "offline" && !locationTbd && (
                <div className="space-y-3 border-t border-border-default pt-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <span id="ws-map-mode-label" className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      Mode Peta Lokasi
                    </span>
                    <div
                      role="group"
                      aria-labelledby="ws-map-mode-label"
                      className="grid h-10 w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200/90 bg-zinc-100 p-1 sm:w-64 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      {([
                        { id: false, label: "Lokasi Biasa" },
                        { id: true, label: "Google Maps" },
                      ] as const).map((option) => {
                        const active = includeMaps === option.id;
                        return (
                          <button
                            key={option.label}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setIncludeMaps(option.id)}
                            className={`flex h-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-white ${
                              active
                                ? "bg-zinc-950 text-white shadow-xs dark:bg-white dark:text-zinc-950"
                                : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                            }`}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="size-1.5 rounded-full bg-white dark:bg-zinc-950"
                              />
                            )}
                            <span>{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {includeMaps && (
                    <WorkshopMapPicker
                      value={mapPoint}
                      venue={location.trim()}
                      onChange={setMapPoint}
                      onSelectLocationName={(name) => {
                        if (!location.trim()) setLocation(name);
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. Tiket, Harga & Pembayaran */}
        <section className="space-y-4 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/90 pb-3 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <span className={SECTION_BADGE_CLASS} aria-hidden="true">3</span>
              <h2 className="text-sm font-bold tracking-tight text-zinc-950 sm:text-base dark:text-white">
                Tiket, Harga & Pembayaran
              </h2>
            </div>

            {separateCapacity && !isUnlimitedQuota && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor="ws-capacity"
                    className="text-[11px] font-semibold text-text-secondary whitespace-nowrap"
                  >
                    Kapasitas Total
                  </Label>
                  <Input
                    id="ws-capacity"
                    type="text"
                    inputMode="numeric"
                    value={capacity || ""}
                    onChange={(e) => setCapacity(parseDigitsToInt(e.target.value))}
                    placeholder="Tanpa batas"
                    className={`${FIELD_INPUT_CLASS} w-28 tabular-nums`}
                  />
                </div>
                <span className="text-[11px] text-text-secondary tabular-nums">
                  Kuota dialokasikan <strong className="text-text-primary">{totalTicketQuota} / {capacity}</strong>
                </span>
              </div>
            )}
            {!(paymentMode === "manual" && priceTbd) && (
              <Button
                type="button"
                size="sm"
                aria-expanded={ticketSettingsOpen}
                onClick={() => setTicketSettingsOpen((open) => !open)}
                className={`h-9 rounded-lg px-3.5 text-xs font-semibold ${BLACK_BUTTON_CLASS}`}
              >
                {ticketSettingsOpen ? "Sembunyikan opsi" : "Atur kategori tiket"}
              </Button>
            )}
          </div>

          {/* Metode Pembayaran: Mayar vs Manual WhatsApp */}
          <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/90 p-4 space-y-3.5 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <span id="ws-payment-mode-label" className="block text-xs font-bold text-zinc-950 dark:text-zinc-50">
                  Metode Pembayaran
                </span>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  {paymentMode === "mayar"
                    ? "Pembayaran & konfirmasi tiket otomatis diproses melalui Mayar."
                    : "Peserta mendaftar & konfirmasi pembayaran langsung ke WhatsApp penanggung jawab."}
                </p>
              </div>
              <div
                id="ws-payment-mode"
                role="group"
                aria-labelledby="ws-payment-mode-label"
                className="grid h-10 w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200/90 bg-zinc-100 p-1 sm:w-72 shrink-0 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {([
                  { id: "mayar", label: "Mayar (Otomatis)" },
                  { id: "manual", label: "Manual (WhatsApp)" },
                ] as const).map((opt) => {
                  const active = paymentMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPaymentMode(opt.id)}
                      className={`flex h-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-white ${
                        active
                          ? "bg-zinc-950 text-white shadow-xs dark:bg-white dark:text-zinc-950"
                          : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-white dark:bg-zinc-950"
                        />
                      )}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {paymentMode === "manual" && (
              <div className="space-y-3.5 border-t border-zinc-200/80 pt-3.5 dark:border-zinc-800">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="ws-manual-wa-name" className={FIELD_LABEL_CLASS}>
                      Nama Penanggung Jawab <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="ws-manual-wa-name"
                      type="text"
                      required
                      value={manualContactName}
                      onChange={(e) => setManualContactName(e.target.value)}
                      placeholder="Contoh: Aldi"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <Label htmlFor="ws-manual-wa-phone" className={FIELD_LABEL_CLASS}>
                      Nomor WhatsApp Penanggung Jawab <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="ws-manual-wa-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      value={manualContactWhatsapp}
                      onChange={(e) => setManualContactWhatsapp(e.target.value)}
                      placeholder="Contoh: 087823239575"
                      className={`${FIELD_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                </div>

                {/* Opsi tanpa harga untuk mode Manual WA */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/90 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/70">
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="ws-price-tbd"
                      className="text-xs font-bold text-zinc-950 dark:text-zinc-50 cursor-pointer"
                    >
                      Tanpa harga (harga belum ditentukan)
                    </Label>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                      {priceTbd
                        ? "Harga disembunyikan di halaman publik — peserta langsung diarahkan bertanya via WhatsApp."
                        : "Aktifkan jika harga belum final dan peserta cukup menghubungi WhatsApp."}
                    </p>
                  </div>
                  <Switch
                    id="ws-price-tbd"
                    checked={priceTbd}
                    onCheckedChange={(checked) => {
                      setPriceTbd(checked);
                      if (checked) {
                        setTicketSettingsOpen(false);
                      }
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {quotaExceeded && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[#FFF0F0] dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-[#DC2626] dark:text-red-300 text-xs font-medium">
              <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
              <span>
                Total kuota tiket ({totalTicketQuota}) melebihi kapasitas acara ({capacity}).
              </span>
            </div>
          )}

          {!(paymentMode === "manual" && priceTbd) && (
          <div className="space-y-3">
            {registration.ticket_types.map((ticket, idx) => {
              const priceError = getTicketPriceError(ticket, globalFeeSettings);
              const fee =
                paymentMode === "manual" || priceError
                  ? 0
                  : calculateDynamicFee(ticket.price, globalFeeSettings, ticket).feeAmount;
              const totalPayable = (Number(ticket.price) || 0) + fee;
              return (
              <div
                key={ticket.id || idx}
                className="rounded-2xl border border-zinc-200/90 bg-white p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:border-zinc-800 dark:bg-zinc-900/60"
              >
                {ticketSettingsOpen && (
                  <div className="grid grid-cols-1 gap-3 border-b border-zinc-200/70 pb-3.5 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1fr)_auto] dark:border-zinc-800">
                    <div>
                      <Label htmlFor={`ws-ticket-${idx}`} className={FIELD_LABEL_CLASS}>Nama Kategori Tiket</Label>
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
                    <div>
                      <Label htmlFor={`ws-quota-${idx}`} className={FIELD_LABEL_CLASS}>
                        Kuota <span className="font-normal text-zinc-500">(Opsional)</span>
                      </Label>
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
                        placeholder="Tanpa batas"
                        className={`${FIELD_INPUT_CLASS} tabular-nums`}
                      />
                    </div>
                    <div>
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
                        <SelectTrigger id={`ws-audience-${idx}`} className={`w-full ${FIELD_INPUT_CLASS}`}>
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
                        className="mt-[22px] h-11 w-11 rounded-[10px] border-zinc-300 dark:border-zinc-700 text-red-500 hover:bg-red-500/10 hover:text-red-600 shrink-0 cursor-pointer"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )}

                {/* Harga Tiket (Hero Prominent, Full-Width) */}
                <div className="min-w-0">
                  <Label htmlFor={`ws-price-${idx}`} className="mb-2 block text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Harga Tiket{" "}
                    {paymentMode === "mayar" && (
                      <span className="text-red-500">*</span>
                    )}
                  </Label>
                  <InputGroup className="h-14 rounded-xl border-2 border-zinc-300 bg-zinc-50/70 px-0 focus-within:border-zinc-950 focus-within:bg-white focus-within:ring-2 focus-within:ring-zinc-950/15 dark:border-zinc-700 dark:bg-zinc-950 dark:focus-within:border-white">
                    <InputGroupAddon aria-hidden="true" className="ps-4 text-base font-bold text-zinc-500">
                      Rp
                    </InputGroupAddon>
                    <InputGroupInput
                      id={`ws-price-${idx}`}
                      aria-describedby={`ws-price-hint-${idx}`}
                      aria-invalid={Boolean(priceError)}
                      type="text"
                      inputMode="numeric"
                      required={paymentMode === "mayar"}
                      value={priceDrafts[idx] ?? (ticket.price ? ticket.price.toLocaleString("id-ID") : "")}
                      onChange={(e) => updatePrice(e, idx)}
                      placeholder={paymentMode === "mayar" ? "Contoh: 149.000" : "0"}
                      className="h-full min-w-0 pe-4 text-2xl font-extrabold tracking-tight text-zinc-950 tabular-nums md:text-2xl dark:text-white"
                    />
                  </InputGroup>
                  <p
                    id={`ws-price-hint-${idx}`}
                    className={`mt-1.5 text-xs ${priceError ? "font-medium text-red-700 dark:text-red-300" : "text-zinc-500 dark:text-zinc-400"}`}
                  >
                    {priceError ||
                      (paymentMode === "mayar"
                        ? "Wajib diisi untuk pembayaran otomatis via Mayar."
                        : "Kosongkan atau aktifkan opsi Tanpa harga di atas jika harga belum final.")}
                  </p>
                </div>

                {paymentMode === "mayar" && ticket.price > 0 && (
                  <ItemFeeSelector
                    compact
                    globalSettings={globalFeeSettings}
                    samplePrice={ticket.price}
                    label={
                      registration.ticket_types.length > 1
                        ? `Biaya Admin Tiket "${ticket.name || "Umum"}"`
                        : "Penetapan Biaya Admin"
                    }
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

                {/* Detail / Rincian Total Pembayaran Peserta */}
                {!priceError && ticket.price > 0 && (
                  <div className="rounded-xl border border-zinc-200/90 bg-zinc-50/90 px-4 py-3 text-xs tabular-nums space-y-1.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                    <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                      <span>Harga tiket</span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatRupiahDisplay(ticket.price)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                      <span>
                        Biaya admin{" "}
                        <span className="text-[11px] text-zinc-500">
                          {paymentMode === "manual"
                            ? "(Manual · WhatsApp)"
                            : ticket.fee_mode === "custom"
                              ? "(Custom)"
                              : "(Global)"}
                        </span>
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {fee > 0 ? `+ ${formatRupiahDisplay(fee)}` : "Rp 0"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-zinc-200/90 pt-2 text-sm font-extrabold text-zinc-950 dark:border-zinc-800 dark:text-white">
                      <span>Total dibayar peserta</span>
                      <span>{formatRupiahDisplay(totalPayable)}</span>
                    </div>
                  </div>
                )}
              </div>
              );
            })}
          </div>
          )}

          {/* Kuota Kursi Terpisah di Luar Kartu Harga (mode single ticket) */}
          {!(paymentMode === "manual" && priceTbd) && !ticketSettingsOpen && registration.ticket_types.length === 1 && (
            <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/90 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="ws-quota-0" className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                    Kuota Kursi <span className="font-normal text-zinc-500">(Opsional)</span>
                  </Label>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    {registration.ticket_types[0].quota > 0
                      ? `Dibatasi maksimal ${registration.ticket_types[0].quota} peserta.`
                      : "Kosongkan jika kuota peserta tidak dibatasi."}
                  </p>
                </div>

                <div className="flex items-center gap-2 sm:w-56">
                  <Input
                    id="ws-quota-0"
                    type="text"
                    inputMode="numeric"
                    value={registration.ticket_types[0].quota || ""}
                    onChange={(e) =>
                      updateTicket(0, {
                        quota: parseDigitsToInt(e.target.value),
                      })
                    }
                    placeholder="Tanpa batas"
                    className={`${FIELD_INPUT_CLASS} font-bold tabular-nums`}
                  />
                  {registration.ticket_types[0].quota > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateTicket(0, { quota: 0 })}
                      className="h-11 px-2.5 text-xs font-semibold text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer shrink-0"
                    >
                      Kosongkan
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {ticketSettingsOpen && <button
            type="button"
            onClick={addTicket}
            className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-colors ${BLACK_BUTTON_CLASS}`}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Tambah Kategori Tiket</span>
          </button>}

        </section>

        {/* 4. Pembicara */}
        <section className="space-y-4 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/90 pb-3 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <span className={SECTION_BADGE_CLASS} aria-hidden="true">4</span>
              <h2 className="text-sm font-bold tracking-tight text-zinc-950 sm:text-base dark:text-white">
                Pembicara
                {!noSpeaker && registration.speakers.length > 0 && (
                  <span className="ml-1.5 text-xs font-semibold text-zinc-500 tabular-nums">
                    ({registration.speakers.length})
                  </span>
                )}
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <Label
                htmlFor="ws-no-speaker"
                className="cursor-pointer text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Tanpa pembicara
              </Label>
              <Switch
                id="ws-no-speaker"
                checked={noSpeaker}
                onCheckedChange={setNoSpeaker}
                className="cursor-pointer data-checked:bg-zinc-950 data-unchecked:bg-zinc-400 dark:data-checked:bg-white dark:data-unchecked:bg-zinc-600"
              />
            </div>
          </div>

          {noSpeaker ? (
            <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/80 px-4 py-3.5 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
              Acara ini tidak menampilkan profil pembicara. Matikan toggle <strong>Tanpa pembicara</strong> jika ingin menambahkan mentor atau pembicara luar.
            </div>
          ) : <div className="space-y-3">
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
                onClick={addExternalSpeaker}
                className={`h-9 shrink-0 rounded-[10px] px-3.5 text-xs font-semibold ${BLACK_BUTTON_CLASS}`}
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

        <section className="space-y-4 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
          <div className="flex items-center gap-2.5 border-b border-zinc-200/90 pb-3 dark:border-zinc-800">
            <span className={SECTION_BADGE_CLASS} aria-hidden="true">5</span>
            <h2 className="text-sm font-bold tracking-tight text-zinc-950 sm:text-base dark:text-white">
              Kontak Bantuan & Pengaturan Tambahan
            </h2>
          </div>

          {/* Nomor Telepon Bantuan (selalu tampil di luar karena wajib sebelum terbit) */}
          <div
            className={`rounded-2xl border p-4 ${
              hasFieldError("support_contact")
                ? "border-red-500 bg-red-50/40 ring-2 ring-red-500/15 dark:border-red-500 dark:bg-red-950/20"
                : "border-zinc-200/90 bg-zinc-50/90 dark:border-zinc-800 dark:bg-zinc-900/50"
            }`}
          >
            <Label htmlFor="ws-contact" className={FIELD_LABEL_CLASS}>
              Nomor Telepon / WhatsApp Bantuan <span className="text-red-500">*</span>
            </Label>
            <Input
              id="ws-contact"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              aria-invalid={hasFieldError("support_contact")}
              value={registration.support_contact}
              onChange={(e) => {
                clearFieldError("support_contact");
                patchReg({ support_contact: e.target.value });
              }}
              placeholder="Contoh: +62 878 2323 9575"
              className={`${FIELD_INPUT_CLASS} tabular-nums ${
                hasFieldError("support_contact") ? "border-red-500" : ""
              }`}
            />
            {renderFieldError("support_contact")}
            <p className="mt-1.5 text-[11px] text-text-muted">
              Wajib diisi sebelum acara diterbitkan. Ditampilkan sebagai kontak bantuan di halaman acara.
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
                    <Check size={13} aria-hidden="true" />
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
                <Button
                  type="button"
                  size="sm"
                  onClick={() => patchReg({ benefitsText: [...benefits, ""].join("\n") })}
                  className={`h-9 rounded-lg px-3.5 text-xs font-semibold ${BLACK_BUTTON_CLASS}`}
                >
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
          <div
            className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
              registration.includes_membership
                ? "border-zinc-950 bg-white dark:border-white dark:bg-zinc-950"
                : "border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950"
            }`}
          >
            <div className="space-y-0.5">
              <Label
                htmlFor="ws-membership-switch"
                className="cursor-pointer text-sm font-bold text-zinc-950 dark:text-zinc-50"
              >
                Termasuk membership Panggung Kreator
              </Label>
              <p id="ws-membership-help" className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                Peserta non-member otomatis menjadi member setelah pendaftaran terkonfirmasi.
              </p>
            </div>
            <Switch
              id="ws-membership-switch"
              aria-describedby="ws-membership-help"
              checked={registration.includes_membership}
              onCheckedChange={(checked) =>
                patchReg({ includes_membership: checked })
              }
              className="shrink-0 cursor-pointer data-checked:bg-zinc-950 data-unchecked:bg-zinc-400 dark:data-checked:bg-white dark:data-unchecked:bg-zinc-600"
            />
          </div>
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
              className={`h-11 flex-1 cursor-pointer rounded-[10px] text-sm font-bold disabled:opacity-50 sm:w-44 sm:flex-initial ${
                mode === "edit" && publishIntent
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>
                    {mode === "edit" && publishIntent
                      ? "Menerbitkan..."
                      : "Menyimpan..."}
                  </span>
                </>
              ) : (
                <span>
                  {mode === "create"
                    ? "Simpan Draf"
                    : publishIntent
                      ? "Terbit"
                      : "Simpan Perubahan"}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={previewOpen}
        onClose={() => closePreview()}
        title="Pratinjau Workshop"
        subtitle={effectiveSlug ? `/acara/${effectiveSlug}` : "Draf Workshop"}
        maxWidth="max-w-lg"
      >
        <div className="flex gap-2" role="group" aria-label="Jenis pratinjau">
          <Button type="button" id="ws-preview-ticket" aria-pressed={previewMode === "ticket"}
            variant={previewMode === "ticket" ? "default" : "outline"} onClick={() => setPreviewMode("ticket")}>Tiket</Button>
          <Button type="button" id="ws-preview-poster" aria-pressed={previewMode === "poster"}
            variant={previewMode === "poster" ? "default" : "outline"} onClick={() => setPreviewMode("poster")}>Poster</Button>
        </div>
        {previewMode === "ticket" ? (
          <>
            {registration.ticket_types.length > 1 && (
              <div>
                <Label htmlFor="ws-preview-category">Kategori pratinjau</Label>
                <select id="ws-preview-category" className={`w-full border ${FIELD_INPUT_CLASS}`}
                  value={previewCategory} onChange={(event) => setPreviewCategory(Number(event.target.value))}>
                  {registration.ticket_types.map((ticket, index) => (
                    <option key={ticket.id || index} value={index}>{ticket.name || `Kategori ${index + 1}`}</option>
                  ))}
                </select>
              </div>
            )}
            <WorkshopTicket preview data={{
              eventTitle: title.trim() || "Judul workshop",
              posterUrl: registration.poster_url || null,
              posterAlt: posterAlt || "Poster workshop",
              scheduleWib: eventDate && startTime ? formatWibSchedule(eventDate, startTime, endTime) : "Jadwal belum diatur",
              locationLabel: location.trim() || (registration.delivery_mode === "online" ? "Platform belum diatur" : "Lokasi belum diatur"),
              participantName: "",
              ticketName: registration.ticket_types[previewCategory]?.name || "Umum",
              ticketCode: "",
            }} />
          </>
        ) : (
          <div className="space-y-3">
            {registration.poster_url ? (
              <Image unoptimized src={registration.poster_url} alt={posterAlt || "Poster workshop"} width={2000} height={500}
                className="aspect-[4/1] w-full rounded-xl bg-bg-well object-cover" />
            ) : <p className="rounded-xl bg-bg-well p-6 text-center text-sm text-text-muted">Belum ada poster</p>}
            <Button type="button" variant="outline" onClick={() => closePreview(true)}>
              {registration.poster_url ? "Edit poster" : "Tambahkan poster"}
            </Button>
          </div>
        )}
      </Modal>
    </form>
  );
}
