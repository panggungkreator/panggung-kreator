export interface PageCapability {
  slug: string;
  label: string;
  group: string;
  hasView: boolean;
  hasCreate: boolean;
  hasEdit: boolean;
  hasDelete: boolean;
}

export const ADMIN_PAGE_REGISTRY: PageCapability[] = [
  { slug: "members",          label: "Member",            group: "MEMBERSHIP & KEUANGAN", hasView: true, hasCreate: false, hasEdit: true,  hasDelete: false },
  { slug: "confirmation",     label: "Pembayaran",        group: "MEMBERSHIP & KEUANGAN", hasView: true, hasCreate: false, hasEdit: true,  hasDelete: false },
  { slug: "packages",         label: "Paket Membership",  group: "MEMBERSHIP & KEUANGAN", hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
  { slug: "voucher",          label: "Voucher",           group: "MEMBERSHIP & KEUANGAN", hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
  { slug: "referral",         label: "Kode Referral",     group: "MEMBERSHIP & KEUANGAN", hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
  { slug: "affiliate_payout", label: "Affiliate Payout",  group: "MEMBERSHIP & KEUANGAN", hasView: true, hasCreate: false, hasEdit: true,  hasDelete: false },
  { slug: "mentoring",        label: "Mentoring",         group: "AKADEMI & KELAS",       hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: false },
  { slug: "resources",        label: "Resources",         group: "AKADEMI & KELAS",       hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
  { slug: "acara",            label: "Kegiatan & Kelas",  group: "KOMUNITAS",             hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
  { slug: "attendance",       label: "Rekap Absensi",     group: "KOMUNITAS",             hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: false },
  { slug: "venue",            label: "Venue",             group: "KOMUNITAS",             hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
  { slug: "partner",          label: "Partner",           group: "KOMUNITAS",             hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
  { slug: "feedback",         label: "Feedback",          group: "KOMUNITAS",             hasView: true, hasCreate: false, hasEdit: true,  hasDelete: true  },
  { slug: "cms_galeri",       label: "Kelola Galeri",     group: "KONTEN (CMS)",          hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
  { slug: "cms_komunitas",    label: "Landing Komunitas", group: "KONTEN (CMS)",          hasView: true, hasCreate: false, hasEdit: true,  hasDelete: false },
  { slug: "cms_akademi",      label: "Landing Akademi",   group: "KONTEN (CMS)",          hasView: true, hasCreate: false, hasEdit: true,  hasDelete: false },
  { slug: "media_library",    label: "Media Library",     group: "KONTEN (CMS)",          hasView: true, hasCreate: true,  hasEdit: false, hasDelete: true  },
  { slug: "analytics",        label: "Analytics",         group: "ANALYTICS",             hasView: true, hasCreate: false, hasEdit: false, hasDelete: false },
  { slug: "system",           label: "System & Logs",     group: "SYSTEM",                hasView: true, hasCreate: true,  hasEdit: true,  hasDelete: true  },
];
