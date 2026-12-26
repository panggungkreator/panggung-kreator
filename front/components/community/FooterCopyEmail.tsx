"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

interface FooterCopyEmailProps {
  email: string;
}

export function FooterCopyEmail({ email }: FooterCopyEmailProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(email).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`mt-3.5 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C025] ${
        copied
          ? "border-[#4ADE80] text-[#86EFAC] bg-[#15803D]/25"
          : "border-white/15 bg-white/5 text-[#F4F4F5] hover:border-[#E8C025] hover:text-[#E8C025]"
      }`}
    >
      {copied ? (
        <Check size={13} strokeWidth={2.5} aria-hidden="true" />
      ) : (
        <Copy size={13} strokeWidth={2} aria-hidden="true" />
      )}
      <span>{copied ? "Email tersalin" : "Salin email resmi"}</span>
    </button>
  );
}
