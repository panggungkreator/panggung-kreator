"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import {
  getInterestLabel,
  type PerformerCard as PerformerCardData,
} from "@/lib/performers/public-profile";
import styles from "./performer.module.css";

interface PerformerCardProps {
  performer: PerformerCardData;
  href: string;
  onSelect?: (username: string) => void;
}

export function PerformerCard({ performer, href, onSelect }: PerformerCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(performer.avatarUrl && failedSrc !== performer.avatarUrl);
  const visibleInterests = performer.interests.slice(0, 2);
  const remainingInterestsCount = Math.max(0, performer.interests.length - visibleInterests.length);

  return (
    <Link
      href={href}
      data-performer-card={performer.username}
      className={styles.card}
      onClick={() => onSelect?.(performer.username)}
    >
      <div className={styles.media}>
        {showImage && performer.avatarUrl ? (
          <img
            src={performer.avatarUrl}
            alt={`Potret ${performer.displayName}`}
            width={360}
            height={480}
            loading="lazy"
            className={styles.photo}
            onError={() => setFailedSrc(performer.avatarUrl)}
          />
        ) : (
          <div className={styles.fallback} aria-hidden="true">
            {performer.displayName.replace(/^@/, "").split(/\s+/).slice(0, 2).map((word) => word[0]).join("")}
          </div>
        )}
      </div>

      <div className={styles.body}>
        <h2 className={styles.name}>{performer.displayName}</h2>

        {(performer.occupation || performer.city) && (
          <div className={styles.meta}>
            {performer.occupation && (
              <span className={styles.occupation}>{performer.occupation}</span>
            )}
            {performer.city && (
              <span className={styles.city}>
                <MapPin size={14} className={styles.cityIcon} aria-hidden="true" />
                <span>{performer.city}</span>
              </span>
            )}
          </div>
        )}

        {visibleInterests.length > 0 && (
          <div className={styles.tags}>
            {visibleInterests.map((interest) => (
              <span key={interest} className={styles.tag}>
                {getInterestLabel(interest)}
              </span>
            ))}
            {remainingInterestsCount > 0 && (
              <span className={`${styles.tag} ${styles.tagMore}`}>
                +{remainingInterestsCount}
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
