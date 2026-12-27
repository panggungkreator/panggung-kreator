"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Briefcase, ExternalLink, Globe, MapPin, User } from "lucide-react";
import {
  getInterestLabel,
  type PerformerDetail,
  type PerformerSocialPlatform,
} from "@/lib/performers/public-profile";
import styles from "./profile.module.css";

interface ProfileHeaderProps {
  performer: PerformerDetail;
  backHref: string;
  initialImageFailed?: boolean;
}

function SocialPlatformIcon({ platform }: { platform: PerformerSocialPlatform }) {
  switch (platform) {
    case "instagram":
      return (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case "tiktok":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.86 4.43V12a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.04-3.43z" />
        </svg>
      );
    case "twitter":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "youtube":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.28 1.64 1.64 0 0 0 0 3.28m1.4 9.74v-8.37H5.06v8.37z" />
        </svg>
      );
    case "spotify":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.16a.75.75 0 0 1-.33-1.46c4.58-1.05 8.51-.6 11.66 1.33a.75.75 0 0 1 .25 1.04zm1.47-3.26a.94.94 0 0 1-1.29.31c-3.23-1.99-8.15-2.56-11.97-1.4a.94.94 0 1 1-.55-1.8c4.37-1.33 9.79-.68 13.5 1.6a.94.94 0 0 1 .31 1.29zm.13-3.4c-3.87-2.3-10.26-2.51-13.96-1.39a1.12 1.12 0 1 1-.65-2.15c4.25-1.29 11.31-1.04 15.76 1.6a1.12 1.12 0 0 1-1.15 1.94z" />
        </svg>
      );
  }
}

export function ProfileHeader({
  performer,
  backHref,
  initialImageFailed = false,
}: ProfileHeaderProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(
    initialImageFailed ? performer.avatarUrl : null
  );

  const showImage = Boolean(performer.avatarUrl && failedSrc !== performer.avatarUrl);
  const bioParagraphs = performer.bio
    ? performer.bio
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    : [];
  const hasExternalLinks = Boolean(performer.portfolioUrl) || performer.socials.length > 0;
  const displayHandle = `@${performer.username}`;
  const showSeparateHandle = performer.displayName.toLowerCase() !== displayHandle.toLowerCase();

  return (
    <>
      <nav aria-label="Navigasi kembali" className={styles.topNav}>
        <Link href={backHref} className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Kembali ke Direktori Performer</span>
        </Link>
      </nav>

      <header className={styles.hero}>
        <div className={styles.portraitWrap}>
          {showImage && performer.avatarUrl ? (
            <img
              src={performer.avatarUrl}
              alt={`Potret ${performer.displayName}`}
              width={420}
              height={560}
              fetchPriority="high"
              className={styles.portrait}
              onError={() => setFailedSrc(performer.avatarUrl)}
            />
          ) : (
            <div className={styles.portraitFallback}>
              <User size={64} strokeWidth={1.4} aria-hidden="true" />
              <span className={styles.fallbackLabel}>{performer.displayName}</span>
            </div>
          )}
        </div>

        <div className={styles.identity}>
          <div>
            <h1 className={styles.name}>{performer.displayName}</h1>

            {(showSeparateHandle || performer.occupation || performer.city) && (
              <div className={styles.submeta}>
                {showSeparateHandle && <span className={styles.handle}>{displayHandle}</span>}
                {performer.occupation && (
                  <span className={styles.submetaItem}>
                    <Briefcase size={15} aria-hidden="true" />
                    <span>{performer.occupation}</span>
                  </span>
                )}
                {performer.city && (
                  <span className={styles.submetaItem}>
                    <MapPin size={15} aria-hidden="true" />
                    <span>{performer.city}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {performer.interests.length > 0 && (
            <div className={styles.tags} aria-label="Bidang keahlian">
              {performer.interests.map((interest) => (
                <span key={interest} className={styles.tag}>
                  {getInterestLabel(interest)}
                </span>
              ))}
            </div>
          )}

          {bioParagraphs.length > 0 && (
            <div className={styles.bio}>
              {bioParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          )}

          <div className={styles.contactBlock} data-contact-block="true">
            <Link href={performer.publicContact.href} className={styles.ctaButton}>
              <span>{performer.publicContact.label}</span>
            </Link>
            <p className={styles.contactNote}>{performer.publicContact.description}</p>
          </div>

          {hasExternalLinks && (
            <div className={styles.linksSection}>
              <span className={styles.linksLabel}>Tautan publik</span>
              <div className={styles.socialRow}>
                {performer.portfolioUrl && (
                  <a
                    href={performer.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLink}
                    aria-label={`Portofolio web ${performer.displayName} (buka di tab baru)`}
                  >
                    <Globe size={16} aria-hidden="true" />
                    <span>Portofolio Web</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}

                {performer.socials.map((social) => (
                  <a
                    key={social.platform}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialLink}
                    aria-label={`${social.label} ${performer.displayName} (buka di tab baru)`}
                  >
                    <SocialPlatformIcon platform={social.platform} />
                    <span>{social.label}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
