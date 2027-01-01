'use client';

import React from 'react';

interface UnruledLogoProps {
  variant?: 'light' | 'dark' | 'mark-only';
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * UNRULED Finalized Brand Emblem & Wordmark
 * Faithfully reproduces the uploaded U-shield & four-point star logo with
 * crisp vector scaling on #FFFFFF and dark/orange surfaces.
 */
export function UnruledLogo({
  variant = 'light',
  showTagline = false,
  size = 'md',
  className = '',
}: UnruledLogoProps) {
  const isDarkSurface = variant === 'dark';
  const primaryColor = isDarkSurface ? '#FFFFFF' : '#151515';
  const subtleColor = isDarkSurface ? 'rgba(255,255,255,0.7)' : '#777777';

  const markSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
  };

  const wordSizes = {
    sm: 'text-sm tracking-[0.28em]',
    md: 'text-base tracking-[0.34em]',
    lg: 'text-xl tracking-[0.4em]',
  };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 200 220"
        fill="none"
        className={`${markSizes[size]} shrink-0`}
        style={{ color: primaryColor }}
        aria-label="UNRULED Crest"
      >
        <path
          d="M100 10C102.8 25.5 110.5 33.2 126 36C110.5 38.8 102.8 46.5 100 62C97.2 46.5 89.5 38.8 74 36C89.5 33.2 97.2 25.5 100 10Z"
          fill="#FF6B1A"
        />
        <path
          d="M32 45C40 49 48 52 56 54V134C56 160 72 178 100 192C128 178 144 160 144 134V54C152 52 160 49 168 45C163 54 161 62 161 72V135C161 171 138 194 100 210C62 194 39 171 39 135V72C39 62 37 54 32 45Z"
          fill="currentColor"
        />
        <path
          d="M68 62C74 64 81 65 88 65V145C88 156 91 163 94 168C79 161 68 148 68 131V62Z"
          fill="currentColor"
        />
        <path
          d="M132 62C126 64 119 65 112 65V145C112 156 109 163 106 168C121 161 132 148 132 131V62Z"
          fill="currentColor"
        />
      </svg>

      {variant !== 'mark-only' && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-extrabold uppercase ${wordSizes[size]}`}
            style={{ color: primaryColor }}
          >
            UNRULED
          </span>
          {showTagline && (
            <span
              className="mt-1 text-[9px] font-semibold tracking-[0.26em] uppercase"
              style={{ color: subtleColor }}
            >
              NO RULES. NO LIMITS.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
