/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface EraMedallionProps {
  eraId: string;
  size?: number;
  active?: boolean;
  visited?: boolean;
  className?: string;
}

const ERA_BEZEL: Record<string, { fill: string; ring: string; inner: string }> = {
  egipto: { fill: '#172E52', ring: '#D4AC62', inner: '#83D9D1' },
  roma: { fill: '#2B1F27', ring: '#D4AC62', inner: '#D98583' },
  renacimiento: { fill: '#251B33', ring: '#C9835B', inner: '#B9ACDF' },
  siglo20: { fill: '#1B3646', ring: '#83D9D1', inner: '#6BBF9B' },
  actualidad: { fill: '#13283F', ring: '#83D9D1', inner: '#B9ACDF' },
};

/**
 * Custom engraved medallions & era-specific artifacts for the 5 eras of DermaTime.
 */
export const EraMedallion: React.FC<EraMedallionProps> = ({
  eraId,
  size = 44,
  active = false,
  visited = true,
  className = '',
}) => {
  const muted = !visited && !active;
  const palette = ERA_BEZEL[eraId] ?? ERA_BEZEL.egipto;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${muted ? 'opacity-65 saturate-50' : ''} ${className}`}
      aria-hidden="true"
    >
      {/* Subtle Spirit Halo Ring when active */}
      {active && (
        <circle
          cx="32"
          cy="32"
          r="31"
          stroke={palette.inner}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
      )}

      {/* Outer Sculpted Bezel */}
      <circle
        cx="32"
        cy="32"
        r="28.5"
        fill={active ? palette.fill : visited ? '#17243A' : '#111A2B'}
        stroke={active ? '#EBD08F' : visited ? palette.ring : '#4A5A75'}
        strokeWidth={active ? '2.3' : '1.7'}
      />
      <circle
        cx="32"
        cy="32"
        r="24"
        stroke={active ? palette.inner : 'rgba(212,172,98,0.28)'}
        strokeOpacity={active ? '0.62' : '0.35'}
        strokeWidth="1"
        strokeDasharray={eraId === 'actualidad' ? undefined : '2.5 2.5'}
      />

      {eraId === 'egipto' && (
        /* Antiguo Egipto: disco solar dorado, pirámide lapislázuli y onda del Nilo turquesa */
        <g>
          <circle cx="32" cy="22.5" r="6" fill="#D4AC62" opacity="0.95" />
          <path
            d="M16 41 L32 23 L48 41 Z"
            fill="#24477A"
            stroke="#EBD08F"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M20 44.5 C26 40, 38 40, 44 44.5"
            stroke="#83D9D1"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path d="M17.5 22.5 H22.5 M41.5 22.5 H46.5" stroke="#EBD08F" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}

      {eraId === 'roma' && (
        /* Roma Antigua: frontón rojo pompeyano, columnas de marfil y basa dorada */
        <g>
          <path
            d="M19 25 L32 16 L45 25 Z"
            fill="#9E3B39"
            stroke="#F2EADB"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <rect x="22" y="25" width="3.5" height="16" rx="0.8" fill="#F2EADB" />
          <rect x="30.25" y="25" width="3.5" height="16" rx="0.8" fill="#F2EADB" />
          <rect x="38.5" y="25" width="3.5" height="16" rx="0.8" fill="#F2EADB" />
          <rect x="18" y="41.5" width="28" height="3.2" rx="1" fill="#D4AC62" />
        </g>
      )}

      {eraId === 'renacimiento' && (
        /* Renacimiento: alambique de cobre y matraz vino/lavanda */
        <g>
          <circle cx="32" cy="36" r="9.5" fill="#291E3C" stroke="#C9835B" strokeWidth="1.5" />
          <path
            d="M29 19 H35 V26.5 L38.5 34 A7 7 0 1 1 25.5 34 L29 26.5 Z"
            fill="#8D3040"
            fillOpacity="0.6"
            stroke="#EBD08F"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M35 22 C41 22, 43 27, 45 31" stroke="#B9ACDF" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="32" cy="16.5" r="2" fill="#D4AC62" />
        </g>
      )}

      {eraId === 'siglo20' && (
        /* Siglo XX: balanza química petróleo & salvia con platillos turquesa */
        <g>
          <path d="M32 17 V44" stroke="#83D9D1" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M23 44 H41" stroke="#D4AC62" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M20 24 H44" stroke="#F2EADB" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M20 24 L16 33 H24 Z" fill="#6BBF9B" fillOpacity="0.45" stroke="#F2EADB" strokeWidth="1.2" />
          <path d="M44 24 L40 33 H48 Z" fill="#83D9D1" fillOpacity="0.45" stroke="#F2EADB" strokeWidth="1.2" />
          <circle cx="32" cy="24" r="2.5" fill="#D4AC62" />
        </g>
      )}

      {eraId === 'actualidad' && (
        /* Actualidad: prisma molecular y escudo celular en turquesa y lavanda */
        <g>
          <polygon
            points="32,16 45,23.5 45,38.5 32,46 19,38.5 19,23.5"
            fill="#16334D"
            stroke="#83D9D1"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon
            points="32,22 39.5,26.3 39.5,35.7 32,40 24.5,35.7 24.5,26.3"
            fill="#83D9D1"
            fillOpacity="0.22"
            stroke="#B9ACDF"
            strokeWidth="1.3"
          />
          <circle cx="32" cy="31" r="3.2" fill="#F2EADB" />
        </g>
      )}
    </svg>
  );
};
