/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SkinState } from '../../data/skincareData';

interface HistoricalSpecimenIllustrationProps {
  eraId: string;
  liquidColor?: string;
  isHarmful?: boolean;
  size?: number;
  className?: string;
}

/**
 * Custom editorial engraving SVG representing the historical vessel,
 * 20th-century apothecary burette, or modern dermatological molecule.
 */
export const HistoricalSpecimenIllustration: React.FC<HistoricalSpecimenIllustrationProps> = ({
  eraId,
  liquidColor = '#83D9D1',
  isHarmful = false,
  size = 64,
  className = '',
}) => {
  const accent = isHarmful ? '#C96A68' : '#3D7F63';

  if (eraId === 'egipto') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 72 72"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle cx="36" cy="36" r="32" stroke="#C89B3C" strokeWidth="1" strokeDasharray="2 3" opacity="0.55" />
        <path
          d="M28 16H44L41 23C46 28 49 36 46 47C44.5 53 40.5 56 36 56C31.5 56 27.5 53 26 47C23 36 26 28 31 23L28 16Z"
          fill="#EFE2C7"
          stroke="#9E7328"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M27.5 39C31 37 41 41 44.5 39C45.2 44 43.5 51 36 53.5C28.5 51 26.8 44 27.5 39Z"
          fill={liquidColor}
          fillOpacity="0.65"
        />
        <path d="M29 29H43" stroke="#9E7328" strokeWidth="1.2" opacity="0.7" />
        <path d="M36 10V14M31 12L32.5 14.5M41 12L39.5 14.5" stroke="#C89B3C" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="53" cy="21" r="2.2" fill={accent} opacity="0.7" />
      </svg>
    );
  }

  if (eraId === 'roma') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 72 72"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle cx="36" cy="36" r="32" stroke="#9E4543" strokeWidth="1" strokeDasharray="3 3" opacity="0.45" />
        <path
          d="M31 15H41L39 22C45 25 48 33 45 43C43.5 48 40 52 38 56H34C32 52 28.5 48 27 43C24 33 27 25 33 22L31 15Z"
          fill="#F2E9DD"
          stroke="#8C3937"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M31 20C24 20 22 25 25 30M41 20C48 20 50 25 47 30"
          stroke="#8C3937"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M27.5 36C32 34.5 40 37.5 44.5 36C44 42 40.5 48 36 51C31.5 48 28 42 27.5 36Z"
          fill={liquidColor}
          fillOpacity="0.6"
        />
        <path d="M26 57H46" stroke="#C89B3C" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (eraId === 'renacimiento') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 72 72"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle cx="36" cy="36" r="32" stroke="#8A4A36" strokeWidth="1" strokeDasharray="2 4" opacity="0.5" />
        <path
          d="M32 14H40V25L49 44C51 49 48 54 42 54H30C24 54 21 49 23 44L32 25V14Z"
          fill="#EFE4D6"
          stroke="#6E3036"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M40 19C47 19 52 24 53 31" stroke="#6E3036" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="2 2" />
        <path
          d="M25.5 41H46.5L48.2 45C49.5 48.5 47 52 42 52H30C25 52 22.5 48.5 23.8 45L25.5 41Z"
          fill={liquidColor}
          fillOpacity="0.65"
        />
        <circle cx="34" cy="35" r="1.5" fill="#C9835B" />
        <circle cx="39" cy="31" r="1.1" fill="#8A4A36" />
      </svg>
    );
  }

  if (eraId === 'siglo20') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 72 72"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle cx="36" cy="36" r="31" stroke="#29475A" strokeWidth="1" opacity="0.3" />
        <path d="M36 9V14M36 58V63M9 36H14M58 36H63" stroke="#3E6A75" strokeWidth="1.2" opacity="0.55" />
        <path
          d="M29 14H43V47C43 52 40 55 36 55C32 55 29 52 29 47V14Z"
          fill="#F4F5EF"
          stroke="#29475A"
          strokeWidth="1.6"
        />
        <rect x="30.5" y="34" width="11" height="17" rx="4.5" fill={liquidColor} fillOpacity="0.65" />
        <path d="M29 22H34M29 28H35M29 34H34M29 40H35M29 46H34" stroke="#29475A" strokeWidth="1.2" strokeLinecap="round" />
        <rect x="27" y="12" width="18" height="3" rx="1.5" fill="#3E6A75" />
      </svg>
    );
  }

  /* Actualidad & Modern Clinical Active Schematic */
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="36" cy="36" r="30" stroke="#5E8299" strokeWidth="1" strokeDasharray="3 4" opacity="0.45" />
      <circle cx="36" cy="36" r="21" stroke="#83D9D1" strokeWidth="1.2" opacity="0.65" />
      <polygon
        points="36,20 48,27 48,41 36,48 24,41 24,27"
        fill={liquidColor}
        fillOpacity="0.22"
        stroke="#29475A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="34" r="5.5" fill={liquidColor} fillOpacity="0.8" stroke="#17243A" strokeWidth="1.3" />
      <circle cx="36" cy="20" r="2.3" fill="#83D9D1" stroke="#17243A" strokeWidth="1" />
      <circle cx="48" cy="41" r="2.3" fill="#B9ACDF" stroke="#17243A" strokeWidth="1" />
      <circle cx="24" cy="41" r="2.3" fill={accent} stroke="#17243A" strokeWidth="1" />
    </svg>
  );
};

interface SkinImpactDiagramProps {
  delta: Partial<SkinState>;
  darkSurface?: boolean;
  className?: string;
}

interface MetricRow {
  key: keyof SkinState;
  label: string;
  value: number;
  isBeneficial: boolean;
}

/**
 * Data-backed visual physiological diagram driven strictly by real
 * deltaState / deltaBenefit values from skincareData.ts.
 */
export const SkinImpactDiagram: React.FC<SkinImpactDiagramProps> = ({
  delta,
  darkSurface = false,
  className = '',
}) => {
  const rows: MetricRow[] = [];

  if (typeof delta.hydration === 'number' && delta.hydration !== 0) {
    rows.push({
      key: 'hydration',
      label: 'Hidratación',
      value: delta.hydration,
      isBeneficial: delta.hydration > 0,
    });
  }
  if (typeof delta.barrierHealth === 'number' && delta.barrierHealth !== 0) {
    rows.push({
      key: 'barrierHealth',
      label: 'Barrera',
      value: delta.barrierHealth,
      isBeneficial: delta.barrierHealth > 0,
    });
  }
  if (typeof delta.irritation === 'number' && delta.irritation !== 0) {
    rows.push({
      key: 'irritation',
      label: 'Irritación',
      value: delta.irritation,
      isBeneficial: delta.irritation < 0,
    });
  }
  if (typeof delta.blemishes === 'number' && delta.blemishes !== 0) {
    rows.push({
      key: 'blemishes',
      label: 'Imperfecciones',
      value: delta.blemishes,
      isBeneficial: delta.blemishes < 0,
    });
  }
  if (typeof delta.hyperpigmentation === 'number' && delta.hyperpigmentation !== 0) {
    rows.push({
      key: 'hyperpigmentation',
      label: 'Manchas',
      value: delta.hyperpigmentation,
      isBeneficial: delta.hyperpigmentation < 0,
    });
  }
  if (typeof delta.oiliness === 'number' && delta.oiliness !== 0) {
    rows.push({
      key: 'oiliness',
      label: 'Sebo',
      value: delta.oiliness,
      isBeneficial: delta.oiliness < 0,
    });
  }

  if (rows.length === 0) return null;

  const trackBg = darkSurface ? 'bg-[#111C2F]' : 'bg-[#17243A]/10';
  const labelText = darkSurface ? 'text-[#C8D5E4]' : 'text-[#314458]';

  return (
    <div className={`space-y-2 ${className}`} aria-label="Diagrama fisiológico de efecto en la piel">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
        {rows.map((row) => {
          const magnitude = Math.min(100, Math.max(12, Math.abs(row.value) * 2.2));
          const sign = row.value > 0 ? `+${row.value}` : `${row.value}`;
          const barColor = row.isBeneficial
            ? 'bg-gradient-to-r from-[#3D7F63] to-[#83D9D1]'
            : 'bg-gradient-to-r from-[#C46664] to-[#D98583]';
          const valueText = row.isBeneficial
            ? darkSurface
              ? 'text-[#83D9D1]'
              : 'text-[#1E5942]'
            : darkSurface
              ? 'text-[#E7A3A1]'
              : 'text-[#8E2F2E]';

          return (
            <div key={row.key} className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className={`font-medium ${labelText}`}>{row.label}</span>
                <span className={`font-mono tabular-nums font-semibold ${valueText}`}>
                  {sign} · {row.isBeneficial ? 'Mejora' : 'Estrés'}
                </span>
              </div>
              <div className={`h-1.5 rounded-full overflow-hidden ${trackBg}`}>
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${magnitude}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface EraArchiveSealProps {
  eraId: string;
  isHarmful?: boolean;
  className?: string;
}

/**
 * Era-specific archival seal / marginalia stamp for historical & clinical dossiers.
 */
export const EraArchiveSeal: React.FC<EraArchiveSealProps> = ({
  eraId,
  isHarmful = false,
  className = '',
}) => {
  const isModern = eraId === 'actualidad';
  const isSiglo20 = eraId === 'siglo20';

  const label = isModern
    ? isHarmful
      ? 'ALERTA DERMATOLÓGICA'
      : 'VALIDACIÓN CLÍNICA'
    : isSiglo20
      ? 'ARCHIVO CLÍNICO · S. XX'
      : eraId === 'egipto'
        ? 'SELLO DEL NILO'
        : eraId === 'roma'
          ? 'SELLO TERMAL'
          : 'SELLO DE BOTICA';

  const toneClass = isHarmful
    ? 'text-[#8C2B29] border-[#C96A68]/55'
    : isModern
      ? 'text-[#1E4F63] border-[#5E8299]/55'
      : isSiglo20
        ? 'text-[#24515A] border-[#3E6A75]/55'
        : 'text-[#6D4C1D] border-[#C89B3C]/60';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 border border-dashed rounded-md text-[10px] font-mono uppercase tracking-wider opacity-85 ${toneClass} ${className}`}
    >
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        {isModern || isSiglo20 ? (
          <>
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.1" />
            <circle cx="6" cy="6" r="1.6" fill="#83D9D1" stroke="currentColor" strokeWidth="0.7" />
          </>
        ) : (
          <>
            <path
              d="M6 1L7.3 4.7L11 6L7.3 7.3L6 11L4.7 7.3L1 6L4.7 4.7L6 1Z"
              stroke="currentColor"
              strokeWidth="1"
              fill="#B9ACDF"
              fillOpacity="0.25"
            />
          </>
        )}
      </svg>
      <span>{label}</span>
    </span>
  );
};

interface FormulationArchitectureDiagramProps {
  materialsUsed: string[];
  isHarmful: boolean;
  eraId: string;
  className?: string;
}

/**
 * Clean unboxed pathway diagram connecting the real documented components
 * (materialsUsed) to the verified dermatological safety outcome.
 */
export const FormulationArchitectureDiagram: React.FC<FormulationArchitectureDiagramProps> = ({
  materialsUsed,
  isHarmful,
  eraId,
  className = '',
}) => {
  if (!materialsUsed || materialsUsed.length === 0) return null;

  const isModern = eraId === 'actualidad';
  const lineTone = isModern ? 'border-[#5E8299]/40 text-[#163042]' : 'border-[#3E6A75]/38 text-[#1C3842]';
  const outcomeTone = isHarmful ? 'text-[#8A2626]' : 'text-[#1E543E]';

  return (
    <div
      className={`flex flex-wrap items-center gap-y-2 gap-x-2 text-[12px] ${className}`}
      aria-label="Esquema de componentes y seguridad"
    >
      {materialsUsed.map((material, idx) => (
        <React.Fragment key={material}>
          <span className={`inline-flex items-center gap-1.5 pb-0.5 border-b border-dashed font-medium ${lineTone}`}>
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-[#83D9D1] ring-1 ring-[#29475A]/35"
            />
            <span>{material}</span>
          </span>
          {idx < materialsUsed.length - 1 && (
            <span aria-hidden="true" className="text-[11px] font-mono text-[#29475A]/55">
              +
            </span>
          )}
        </React.Fragment>
      ))}
      <span aria-hidden="true" className="text-xs font-mono text-[#29475A]/65 px-0.5">
        →
      </span>
      <span className={`inline-flex items-center gap-1.5 font-serif font-bold text-[11px] ${outcomeTone}`}>
        <span
          aria-hidden="true"
          className={`w-2 h-2 rounded-full ${isHarmful ? 'bg-[#C96A68]' : 'bg-[#3D7F63]'}`}
        />
        <span>{isHarmful ? 'Estrés de barrera' : 'Perfil tolerado'}</span>
      </span>
    </div>
  );
};

interface SpiritAmbientFiligreeProps {
  className?: string;
}

/**
 * Restrained Skin Spirit luminous ornament (pearl + ice-blue + lavender motes).
 */
export const SpiritAmbientFiligree: React.FC<SpiritAmbientFiligreeProps> = ({
  className = '',
}) => (
  <svg
    width="76"
    height="16"
    viewBox="0 0 76 16"
    fill="none"
    className={`pointer-events-none select-none ${className}`}
    aria-hidden="true"
  >
    <path
      d="M2 8C16 2.5 26 13.5 38 8C50 2.5 60 13.5 74 8"
      stroke="#83D9D1"
      strokeWidth="0.9"
      strokeOpacity="0.48"
      strokeLinecap="round"
    />
    <path
      d="M38 3L39.2 6.8L43 8L39.2 9.2L38 13L36.8 9.2L33 8L36.8 6.8L38 3Z"
      fill="#F7F2E7"
      fillOpacity="0.88"
    />
    <circle cx="16" cy="6.2" r="1.4" fill="#B9ACDF" fillOpacity="0.75" />
    <circle cx="60" cy="9.8" r="1.4" fill="#83D9D1" fillOpacity="0.8" />
  </svg>
);

