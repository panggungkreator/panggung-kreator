"use client";

import React, { useRef } from "react";
import {
  cleanSocialHandleInput,
  formatIndonesianPhone,
  type IdentityFieldErrors,
  type IdentityFormValues,
} from "./checkout-form";
import styles from "./checkout.module.css";

interface IdentityStepProps {
  values: IdentityFormValues;
  errors: IdentityFieldErrors;
  onChange: (field: keyof IdentityFormValues, value: string) => void;
  onSubmit: (focusFirstError: (field: keyof IdentityFieldErrors) => void) => void | Promise<void>;
}

export function IdentityStep({
  values,
  errors,
  onChange,
  onSubmit,
}: IdentityStepProps) {
  const fullNameRef = useRef<HTMLInputElement | null>(null);
  const whatsappRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);

  const focusField = (field: keyof IdentityFieldErrors) => {
    if (field === "fullName") fullNameRef.current?.focus();
    else if (field === "whatsapp") whatsappRef.current?.focus();
    else if (field === "email") emailRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit(focusField);
  };

  return (
    <section className={`${styles.panel} ${styles.identityPanel}`} aria-labelledby="identity-step-heading">
      <h2 id="identity-step-heading" className={styles.panelHeading}>
        <span aria-hidden="true">1</span>
        Informasi personal
      </h2>

      <form id="checkout-form" onSubmit={handleSubmit} noValidate>
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label htmlFor="checkout-fullName" className={styles.label}>
              Nama lengkap <span aria-hidden="true">*</span>
            </label>
            <input
              ref={fullNameRef}
              id="checkout-fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              value={values.fullName}
              onChange={(e) => onChange("fullName", e.target.value)}
              placeholder="Sesuai identitas resmi"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "checkout-fullName-error" : undefined}
              className={`${styles.input} ${errors.fullName ? styles.inputError : ""}`}
            />
            {errors.fullName && (
              <p id="checkout-fullName-error" className={styles.fieldError} role="alert">
                {errors.fullName}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="checkout-stageName" className={styles.label}>
              Nama panggung
              <span className={styles.optional}>(Opsional)</span>
            </label>
            <input
              id="checkout-stageName"
              name="stageName"
              type="text"
              autoComplete="nickname"
              value={values.stageName}
              onChange={(e) => onChange("stageName", e.target.value)}
              placeholder="Nama panggilan atau panggung"
              className={styles.input}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="checkout-whatsapp" className={styles.label}>
              Nomor WhatsApp <span aria-hidden="true">*</span>
            </label>
            <input
              ref={whatsappRef}
              id="checkout-whatsapp"
              name="whatsapp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={values.whatsapp}
              onChange={(e) => onChange("whatsapp", formatIndonesianPhone(e.target.value))}
              placeholder="0812-3456-7890"
              aria-invalid={Boolean(errors.whatsapp)}
              aria-describedby={errors.whatsapp ? "checkout-whatsapp-error" : undefined}
              className={`${styles.input} ${errors.whatsapp ? styles.inputError : ""}`}
            />
            {errors.whatsapp && (
              <p id="checkout-whatsapp-error" className={styles.fieldError} role="alert">
                {errors.whatsapp}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="checkout-email" className={styles.label}>
              Alamat email <span aria-hidden="true">*</span>
            </label>
            <input
              ref={emailRef}
              id="checkout-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={values.email}
              onChange={(e) => onChange("email", e.target.value)}
              placeholder="nama@email.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "checkout-email-error" : undefined}
              className={`${styles.input} ${errors.email ? styles.inputError : ""}`}
            />
            {errors.email && (
              <p id="checkout-email-error" className={styles.fieldError} role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="checkout-instagram" className={styles.label}>
              Akun Instagram
              <span className={styles.optional}>(Opsional)</span>
            </label>
            <div className={styles.inputWrap}>
              <span className={styles.inputPrefix} aria-hidden="true">
                @
              </span>
              <input
                id="checkout-instagram"
                name="instagram"
                type="text"
                autoComplete="off"
                value={values.instagram}
                onChange={(e) => onChange("instagram", cleanSocialHandleInput(e.target.value))}
                placeholder="username"
                className={`${styles.input} ${styles.inputWithPrefix}`}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="checkout-tiktok" className={styles.label}>
              Akun TikTok
              <span className={styles.optional}>(Opsional)</span>
            </label>
            <div className={styles.inputWrap}>
              <span className={styles.inputPrefix} aria-hidden="true">
                @
              </span>
              <input
                id="checkout-tiktok"
                name="tiktok"
                type="text"
                autoComplete="off"
                value={values.tiktok}
                onChange={(e) => onChange("tiktok", cleanSocialHandleInput(e.target.value))}
                placeholder="username"
                className={`${styles.input} ${styles.inputWithPrefix}`}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="checkout-profession" className={styles.label}>
              Profesi saat ini
              <span className={styles.optional}>(Opsional)</span>
            </label>
            <input
              id="checkout-profession"
              name="profession"
              type="text"
              autoComplete="organization-title"
              value={values.profession}
              onChange={(e) => onChange("profession", e.target.value)}
              placeholder="Contoh: Mahasiswa"
              className={styles.input}
            />
          </div>
        </div>
      </form>
    </section>
  );
}
