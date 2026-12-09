/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  HISTORICAL_ERAS,
  SkinState,
  calculateSkinHealthScore,
} from '../data/skincareData';
import { SkinEvolutionState, EvolutionSnapshot } from '../utils/skinEvolution';
import { AlchemicalModalShell } from './ui/AlchemicalModalShell';
import { EraMedallion } from './ui/EraMedallion';
import {
  Activity,
  Sun,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  History,
  Droplets,
} from 'lucide-react';

interface SkinEvolutionModalProps {
  isOpen: boolean;
  skinState: SkinState;
  evolutionState: SkinEvolutionState;
  currentEraId: string;
  onClose: () => void;
}

const MetricBar: React.FC<{
  label: string;
  value: number;
  tone: 'teal' | 'gold' | 'emerald' | 'coral' | 'lavender';
  hint?: string;
}> = ({ label, value, tone, hint }) => {
  const colorMap = {
    teal: 'bg-[#83D9D1]',
    gold: 'bg-[#D4AC62]',
    emerald: 'bg-[#6BBF9B]',
    coral: 'bg-[#D98583]',
    lavender: 'bg-[#B9ACDF]',
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#D4E0EE] font-medium">{label}</span>
        <span className="font-mono tabular-nums font-semibold text-[#FAF3E3]">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-[#0E1728] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorMap[tone]}`}
          style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
        />
      </div>
      {hint && <p className="text-[10px] text-[#9EB4CC] leading-snug">{hint}</p>}
    </div>
  );
};

const MilestoneColumn: React.FC<{
  title: string;
  snapshot: EvolutionSnapshot | null;
  emptyText?: string;
  accentClass: string;
}> = ({ title, snapshot, emptyText, accentClass }) => {
  if (!snapshot) {
    return (
      <div className="py-3 md:py-0 md:px-4 first:md:pl-0 last:md:pr-0 space-y-2">
        <div className={`text-xs font-serif font-bold ${accentClass}`}>{title}</div>
        <p className="text-xs text-[#9EB4CC] italic leading-relaxed">
          {emptyText ?? 'Aún sin registrar en esta partida.'}
        </p>
      </div>
    );
  }

  const eraName =
    HISTORICAL_ERAS.find((e) => e.id === snapshot.eraId)?.name ?? snapshot.eraId;

  return (
    <div className="py-3 md:py-0 md:px-4 first:md:pl-0 last:md:pr-0 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-serif font-bold ${accentClass}`}>{title}</span>
        <span className="font-mono tabular-nums text-xs font-bold text-[#FAF3E3]">
          {snapshot.skinHealth}%
        </span>
      </div>
      <div className="text-[10px] font-mono text-[#9EB4CC]">{eraName}</div>
      <div className="space-y-1.5 text-[11px]">
        <div className="flex justify-between text-[#D4E0EE]">
          <span>Hidratación</span>
          <span className="font-mono tabular-nums text-[#83D9D1]">{snapshot.skinState.hydration}%</span>
        </div>
        <div className="flex justify-between text-[#D4E0EE]">
          <span>Barrera</span>
          <span className="font-mono tabular-nums text-[#6BBF9B]">{snapshot.skinState.barrierHealth}%</span>
        </div>
        <div className="flex justify-between text-[#D4E0EE]">
          <span>Irritación</span>
          <span className="font-mono tabular-nums text-[#D98583]">{snapshot.skinState.irritation}%</span>
        </div>
        <div className="flex justify-between text-[#D4E0EE]">
          <span>Manchas</span>
          <span className="font-mono tabular-nums text-[#D4AC62]">{snapshot.skinState.hyperpigmentation}%</span>
        </div>
      </div>
    </div>
  );
};

export const SkinEvolutionModal: React.FC<SkinEvolutionModalProps> = ({
  isOpen,
  skinState,
  evolutionState,
  currentEraId,
  onClose,
}) => {
  const { exposure, uvShieldStrength, initialSnapshot, afterExperimentSnapshot, afterCareSnapshot } =
    evolutionState;

  const currentSnapshot: EvolutionSnapshot = {
    label: 'Estado actual',
    eraId: currentEraId,
    skinState,
    skinHealth: calculateSkinHealthScore(skinState),
    exposure,
    uvShieldStrength,
  };

  const careOrCurrent = afterCareSnapshot ?? (evolutionState.totalEvents > 0 ? currentSnapshot : null);

  return (
    <AlchemicalModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Evolución Cutánea y Exposición Acumulada"
      subtitle="Comparativa entre efectos transitorios, daño persistente y recuperación progresiva"
      headerIcon={<Activity className="w-5 h-5" />}
      maxWidthClass="max-w-3xl"
      surfaceVariant="wood"
      bodyClassName="px-4 sm:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6"
      closeLabel="Cerrar evolución cutánea"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="dt-btn-primary py-2 px-6 rounded-full text-xs font-serif font-bold min-h-[42px]"
        >
          Volver al laboratorio
        </button>
      }
    >
      {/* 1. Comparativa de hitos: Inicial -> Tras experimentar -> Tras cuidados */}
      <section className="space-y-3 pb-5 border-b border-[#83D9D1]/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif font-bold text-sm text-[#FAF3E3] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#83D9D1]" />
            <span>Comparativa de evolución en tu partida</span>
          </h3>
          <span className="text-[11px] font-mono text-[#83D9D1]">
            Salud actual: {currentSnapshot.skinHealth}%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#83D9D1]/18">
          <MilestoneColumn
            title="Estado inicial"
            snapshot={initialSnapshot}
            accentClass="text-[#B9ACDF]"
          />
          <MilestoneColumn
            title="Después de experimentar"
            snapshot={afterExperimentSnapshot}
            emptyText="Prueba tratamientos históricos o mitos para registrar el impacto experimental."
            accentClass="text-[#D98583]"
          />
          <MilestoneColumn
            title="Después de los cuidados"
            snapshot={careOrCurrent}
            emptyText="Aplica activos reparadores, hidratantes o fotoprotección para observar la recuperación."
            accentClass="text-[#6BBF9B]"
          />
        </div>
      </section>

      {/* 2. Efectos transitorios / recuperables vs Daño acumulativo persistente */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-7 pb-5 border-b border-[#83D9D1]/20">
        <div className="space-y-3">
          <div className="font-serif font-bold text-xs uppercase tracking-wider text-[#83D9D1] flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5" />
            <span>Indicadores transitorios y recuperables</span>
          </div>
          <MetricBar
            label="Deterioro de barrera acumulado"
            value={exposure.barrierDamage}
            tone="coral"
            hint="Mejora gradualmente con ceramidas, emolientes y evitando sobreexfoliación."
          />
          <MetricBar
            label="Irritación e inflamación recurrentes"
            value={exposure.recurrentIrritation}
            tone="coral"
            hint="Se atenúa progresivamente al suspender irritantes y usar activos calmantes."
          />
          <MetricBar
            label="Estrés oxidativo"
            value={exposure.oxidativeStress}
            tone="lavender"
            hint="Los antioxidantes (Vit. C, E, ferúlico) ayudan a amortiguarlo parcialmente."
          />
          <MetricBar
            label="Protección y cuidados adecuados"
            value={exposure.protectiveCare}
            tone="emerald"
          />
        </div>

        <div className="space-y-3 md:border-l md:border-[#83D9D1]/18 md:pl-7">
          <div className="font-serif font-bold text-xs uppercase tracking-wider text-[#D4AC62] flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5" />
            <span>Huella acumulativa persistente</span>
          </div>
          <MetricBar
            label="Radiación UV acumulada"
            value={exposure.cumulativeUV}
            tone="gold"
            hint="Conserva su huella persistente: el filtro solar evita nuevo daño UV, pero no borra exposiciones pasadas."
          />
          <MetricBar
            label="Exposición repetida a sustancias tóxicas"
            value={exposure.toxicExposure}
            tone="coral"
            hint="Metales pesados (plomo/galena/cerussa) y sales radiactivas históricas dejan huella educativa persistente."
          />

          <div className="pt-2 border-t border-[#83D9D1]/16 flex items-start gap-2.5 text-xs">
            <ShieldCheck
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                uvShieldStrength >= 40 ? 'text-[#6BBF9B]' : 'text-[#9EB4CC]'
              }`}
            />
            <div>
              <div className="font-serif font-bold text-[#FAF3E3]">
                Prevención UV activa: <span className="font-mono text-[#83D9D1]">{uvShieldStrength}%</span>
              </div>
              <p className="text-[11px] text-[#B9C8DA] leading-snug mt-0.5">
                {uvShieldStrength > 0
                  ? 'El fotoprotector activo reduce futuras acumulaciones de radiación UV sin borrar el historial previo.'
                  : 'Sin filtro UV activo: nuevas exposiciones solares o fotosensibilizantes se acumularán directamente.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Evolución acumulada durante el recorrido por las 5 épocas */}
      <section className="space-y-3">
        <div className="font-serif font-bold text-xs uppercase tracking-wider text-[#B9ACDF] flex items-center gap-1.5">
          <History className="w-3.5 h-3.5" />
          <span>Recorrido histórico acumulado (5 épocas)</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {HISTORICAL_ERAS.map((era) => {
            const rec = evolutionState.eraRecords[era.id];
            const tested = rec?.practicesCount ?? 0;
            return (
              <div
                key={era.id}
                className={`py-2.5 px-2.5 rounded-xl border text-xs space-y-1.5 ${
                  era.id === currentEraId
                    ? 'bg-[#192E47]/90 border-[#D4AC62]/70'
                    : tested > 0
                      ? 'bg-[#132238]/75 border-[#83D9D1]/35'
                      : 'bg-[#0F1A2B]/55 border-[#29475A]/45 opacity-75'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <EraMedallion eraId={era.id} size={18} visited={tested > 0} active={era.id === currentEraId} />
                  <span className="font-serif font-bold text-[11px] text-[#FAF3E3] truncate">
                    {era.name}
                  </span>
                </div>
                {tested > 0 ? (
                  <div className="text-[10px] font-mono text-[#C8D8E8] space-y-0.5">
                    <div>Prácticas: {tested}</div>
                    {rec.uvGain > 0 && <div className="text-[#D4AC62]">+{rec.uvGain} UV</div>}
                    {rec.toxicGain > 0 && <div className="text-[#D98583]">+{rec.toxicGain} Tóx.</div>}
                    {rec.careGain > 0 && <div className="text-[#6BBF9B]">+{rec.careGain} Cuid.</div>}
                  </div>
                ) : (
                  <div className="text-[10px] text-[#8DA2BD]">Sin pruebas aún</div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <p className="pt-2 border-t border-[#83D9D1]/16 text-[11px] text-[#9DB0C7] italic flex items-center justify-center gap-1.5 text-center">
        <AlertTriangle className="w-3.5 h-3.5 text-[#D4AC62] shrink-0" />
        <span>
          Simulación educativa sobre exposición acumulada y barrera cutánea; no constituye diagnóstico clínico ni equivalencia con edad biológica real.
        </span>
      </p>
    </AlchemicalModalShell>
  );
};
