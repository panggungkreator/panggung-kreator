"use client";

import React, { useEffect, useRef, useState } from "react";
import { Award, ExternalLink, Eye, Image as ImageIcon, Link2, Video } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  ITEM_TYPE_LABELS,
  MEDIA_SOURCE_LABELS,
  PILLAR_LABELS,
  sanitizeImageUrl,
  sanitizePublicUrl,
  type PerformerPortfolioItem,
} from "@/lib/performers/public-profile";
import styles from "./profile.module.css";

export interface PortfolioPresentation {
  canPreviewImage: boolean;
  previewImageUrl: string | null;
  cardThumbnailUrl: string | null;
  externalHref: string | null;
  isTextOnlyAchievement: boolean;
  actionLabel: string | null;
}

export function resolvePortfolioPresentation(item: PerformerPortfolioItem): PortfolioPresentation {
  const safeMediaUrl = sanitizePublicUrl(item.mediaUrl);
  const safeThumbnailUrl = sanitizeImageUrl(item.thumbnailUrl);

  if (item.itemType === "image") {
    const previewImageUrl = safeMediaUrl ?? safeThumbnailUrl;
    const cardThumbnailUrl = safeThumbnailUrl ?? safeMediaUrl;
    return {
      canPreviewImage: Boolean(previewImageUrl),
      previewImageUrl,
      cardThumbnailUrl,
      externalHref: safeMediaUrl,
      isTextOnlyAchievement: false,
      actionLabel: previewImageUrl ? "Lihat foto" : null,
    };
  }

  if (item.itemType === "achievement") {
    return {
      canPreviewImage: false,
      previewImageUrl: null,
      cardThumbnailUrl: safeThumbnailUrl,
      externalHref: safeMediaUrl,
      isTextOnlyAchievement: !safeThumbnailUrl,
      actionLabel: safeMediaUrl ? "Lihat kredensial" : null,
    };
  }

  return {
    canPreviewImage: false,
    previewImageUrl: null,
    cardThumbnailUrl: safeThumbnailUrl,
    externalHref: safeMediaUrl,
    isTextOnlyAchievement: false,
    actionLabel: safeMediaUrl
      ? item.itemType === "video"
        ? "Buka video"
        : "Buka tautan"
      : null,
  };
}

export interface TrackViewResult {
  ok: boolean;
  viewCount: number | null;
  skipped?: boolean;
}

export function createPortfolioViewTracker(fetcher?: typeof fetch) {
  const inFlight = new Set<string>();

  return {
    async track(itemId: string): Promise<TrackViewResult> {
      const cleanId = itemId.trim();
      if (!cleanId || inFlight.has(cleanId)) {
        return { ok: false, viewCount: null, skipped: true };
      }

      const activeFetch = fetcher ?? (typeof fetch === "function" ? fetch : undefined);
      if (!activeFetch) {
        return { ok: false, viewCount: null };
      }

      inFlight.add(cleanId);
      try {
        const res = await activeFetch(`/api/portfolio/${encodeURIComponent(cleanId)}/view`, {
          method: "POST",
          keepalive: true,
        });
        if (!res.ok) {
          return { ok: false, viewCount: null };
        }
        let viewCount: number | null = null;
        try {
          const body = (await res.json()) as { view_count?: unknown };
          if (typeof body?.view_count === "number" && Number.isFinite(body.view_count)) {
            viewCount = Math.max(0, Math.floor(body.view_count));
          }
        } catch {
          viewCount = null;
        }
        return { ok: true, viewCount };
      } catch {
        return { ok: false, viewCount: null };
      } finally {
        inFlight.delete(cleanId);
      }
    },
  };
}

interface PreviewState {
  id: string;
  title: string;
  imageUrl: string;
  description: string | null;
  externalHref: string | null;
  baseViewCount: number;
}

interface PortfolioClientProps {
  items: PerformerPortfolioItem[];
  hasError: boolean;
}

export function PortfolioClient({ items, hasError }: PortfolioClientProps) {
  const [viewCountOverrides, setViewCountOverrides] = useState<Record<string, number>>({});
  const [previewItem, setPreviewItem] = useState<PreviewState | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [modalImageFailed, setModalImageFailed] = useState(false);

  const trackerRef = useRef<ReturnType<typeof createPortfolioViewTracker> | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Pindahkan fokus ke tombol tutup di dalam dialog agar navigasi keyboard langsung masuk modal
  useEffect(() => {
    if (!previewItem) return;
    const frameId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [previewItem]);

  const getTracker = () => {
    if (!trackerRef.current) {
      trackerRef.current = createPortfolioViewTracker();
    }
    return trackerRef.current;
  };

  const handleTrackView = async (itemId: string, baseViewCount: number) => {
    const result = await getTracker().track(itemId);
    if (!result.ok) return;

    setViewCountOverrides((prev) => ({
      ...prev,
      [itemId]:
        result.viewCount !== null
          ? result.viewCount
          : (prev[itemId] ?? baseViewCount) + 1,
    }));
  };

  const handleOpenPreview = (
    item: PerformerPortfolioItem,
    previewImageUrl: string,
    externalHref: string | null,
    triggerEl: HTMLButtonElement | null
  ) => {
    triggerRef.current = triggerEl;
    setModalImageFailed(false);
    setPreviewItem({
      id: item.id,
      title: item.title,
      imageUrl: previewImageUrl,
      description: item.description,
      externalHref,
      baseViewCount: item.viewCount,
    });
  };

  const handleClosePreview = () => {
    setPreviewItem(null);
    setModalImageFailed(false);
    const triggerToRestore = triggerRef.current;
    if (triggerToRestore && typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        triggerToRestore.focus();
      });
    }
  };

  return (
    <section className={styles.section} aria-labelledby="performer-portfolio-heading">
      <div className={styles.sectionHeader}>
        <h2 id="performer-portfolio-heading" className={styles.sectionTitle}>
          Portofolio &amp; Pencapaian
        </h2>
        {!hasError && items.length > 0 && (
          <span className={styles.sectionCount}>{items.length} karya</span>
        )}
      </div>

      {hasError ? (
        <div className={styles.stateBox} role="alert">
          <p className={styles.stateBody}>
            Bagian portofolio dan pencapaian belum dapat dimuat saat ini. Muat ulang halaman untuk
            mencoba lagi.
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className={styles.stateBox}>
          <p className={styles.stateBody}>Belum ada karya publik yang ditampilkan.</p>
        </div>
      ) : (
        <div className={styles.portfolioGrid}>
          {items.map((item) => {
            const displayViewCount = viewCountOverrides[item.id] ?? item.viewCount;
            const pres = resolvePortfolioPresentation(item);
            const hasWorkingThumb = Boolean(pres.cardThumbnailUrl && !failedThumbIds[item.id]);
            const pillarLabel = PILLAR_LABELS[item.pillar] ?? item.pillar;
            const typeLabel = ITEM_TYPE_LABELS[item.itemType] ?? item.itemType;
            const sourceLabel = MEDIA_SOURCE_LABELS[item.mediaSource] ?? item.mediaSource;

            return (
              <article key={item.id} className={styles.portfolioCard} data-portfolio-id={item.id}>
                {pres.isTextOnlyAchievement ? (
                  <div className={styles.achievementSurface}>
                    <span className={styles.achievementBadge}>
                      <Award size={16} aria-hidden="true" />
                      <span>Pencapaian</span>
                    </span>
                  </div>
                ) : (
                  <div className={styles.portfolioMedia}>
                    {pres.canPreviewImage && pres.previewImageUrl ? (
                      <button
                        type="button"
                        className={styles.portfolioImageButton}
                        aria-label={`Lihat pratinjau foto ${item.title}`}
                        onClick={(e) =>
                          handleOpenPreview(
                            item,
                            pres.previewImageUrl!,
                            pres.externalHref,
                            e.currentTarget
                          )
                        }
                      >
                        {hasWorkingThumb && pres.cardThumbnailUrl ? (
                          <img
                            src={pres.cardThumbnailUrl}
                            alt={item.title}
                            width={640}
                            height={400}
                            loading="lazy"
                            className={styles.portfolioThumb}
                            onError={() =>
                              setFailedThumbIds((prev) => ({ ...prev, [item.id]: true }))
                            }
                          />
                        ) : (
                          <span className={styles.portfolioPlaceholder}>
                            <ImageIcon size={28} aria-hidden="true" />
                            <span>Pratinjau foto tersedia</span>
                          </span>
                        )}
                      </button>
                    ) : hasWorkingThumb && pres.cardThumbnailUrl ? (
                      <img
                        src={pres.cardThumbnailUrl}
                        alt={item.title}
                        width={640}
                        height={400}
                        loading="lazy"
                        className={styles.portfolioThumb}
                        onError={() =>
                          setFailedThumbIds((prev) => ({ ...prev, [item.id]: true }))
                        }
                      />
                    ) : (
                      <div className={styles.portfolioPlaceholder} aria-hidden="true">
                        {item.itemType === "video" ? (
                          <Video size={28} />
                        ) : item.itemType === "image" ? (
                          <ImageIcon size={28} />
                        ) : item.itemType === "achievement" ? (
                          <Award size={28} />
                        ) : (
                          <Link2 size={28} />
                        )}
                        <span>{typeLabel}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className={styles.portfolioBody}>
                  <div className={styles.portfolioMetaRow}>
                    <div className={styles.portfolioBadges}>
                      <span className={styles.portfolioTag}>{pillarLabel}</span>
                      {item.isFeatured && (
                        <span className={`${styles.portfolioTag} ${styles.featuredTag}`}>
                          Pilihan
                        </span>
                      )}
                    </div>

                    <span
                      className={styles.viewCounter}
                      aria-label={`${displayViewCount} tayangan`}
                    >
                      <Eye size={14} aria-hidden="true" />
                      <span>{displayViewCount}</span>
                    </span>
                  </div>

                  <h3 className={styles.portfolioTitle}>{item.title}</h3>

                  {item.description && <p className={styles.portfolioDesc}>{item.description}</p>}

                  <div className={styles.portfolioFooter}>
                    <span className={styles.sourceLabel}>
                      {typeLabel} · {sourceLabel}
                    </span>

                    {pres.canPreviewImage && pres.previewImageUrl ? (
                      <button
                        type="button"
                        className={styles.portfolioAction}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenPreview(
                            item,
                            pres.previewImageUrl!,
                            pres.externalHref,
                            e.currentTarget
                          );
                        }}
                      >
                        <span>Lihat foto</span>
                      </button>
                    ) : pres.externalHref && pres.actionLabel ? (
                      <a
                        href={pres.externalHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.portfolioAction}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleTrackView(item.id, item.viewCount);
                        }}
                      >
                        <span>{pres.actionLabel}</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    ) : item.itemType !== "achievement" ? (
                      <span className={styles.unavailableNote}>Tautan belum tersedia</span>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={previewItem !== null}
        onClose={handleClosePreview}
        title={previewItem?.title ?? "Pratinjau Karya"}
        subtitle="Pratinjau foto karya publik"
        maxWidth="max-w-3xl"
      >
        {previewItem && (
          <div className={styles.modalBody}>
            {!modalImageFailed ? (
              <img
                src={previewItem.imageUrl}
                alt={previewItem.title}
                className={styles.modalImage}
                onError={() => setModalImageFailed(true)}
              />
            ) : (
              <div className={styles.stateBox}>
                <p className={styles.stateBody}>
                  Gambar tidak dapat dimuat saat ini.
                </p>
              </div>
            )}

            {previewItem.description && (
              <p className={styles.portfolioDesc}>{previewItem.description}</p>
            )}

            <div className={styles.modalMeta}>
              <button
                ref={closeButtonRef}
                type="button"
                className={styles.outlineButton}
                onClick={handleClosePreview}
              >
                Tutup pratinjau
              </button>

              {previewItem.externalHref && (
                <a
                  href={previewItem.externalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.ctaButton}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleTrackView(previewItem.id, previewItem.baseViewCount);
                  }}
                >
                  <span>Buka tautan karya</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
