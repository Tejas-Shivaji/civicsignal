import { useEffect } from 'react';
import { CheckCircle2, Cpu, Lock, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { HealthInfo } from '../types';

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
  health: HealthInfo | null;
}

export function ArchitectureModal({ open, onClose, health }: ArchitectureModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const primaryModel = health?.gemini_model || 'Configured via GEMINI_MODEL';
  const fallbackList =
    health?.gemini_fallback_models && health.gemini_fallback_models.length > 0
      ? health.gemini_fallback_models.join(', ')
      : 'None configured';
  const stage1Badge = health?.stage1_gate_enabled
    ? health.stage1_gate_model || 'Enabled'
    : 'Optional · Skipped';

  const stages = [
    {
      step: '01',
      title: 'Privacy, Spatial Guard & Map',
      badge: 'Pillow · Leaflet + OSM',
      description:
        'Strips EXIF GPS metadata from uploads, resizes >2048px images, checks a 100m / 7-day duplicate radius, and renders interactive Leaflet + OpenStreetMap pins.',
      icon: Lock,
    },
    {
      step: '02',
      title: 'Stage 1 Civic Gate',
      badge: stage1Badge,
      description:
        'Optional calibrated civic-issue pre-gate via GEMINI_DECISION_MODEL (skipped unless explicitly configured; falls back cleanly to Stage 2).',
      icon: ShieldCheck,
    },
    {
      step: '03',
      title: 'Gemini Multimodal Triage & Python Routing',
      badge: primaryModel,
      description: `Fuses photo + voice/text into structured JSON (fallbacks: ${fallbackList}). Department assignment uses deterministic Python mapping, not a government routing API.`,
      icon: Cpu,
    },
    {
      step: '04',
      title: 'Closed-Loop Resolution Audit',
      badge: 'Gemini-Assisted Diff',
      description:
        'Compares Before vs. After photos with Gemini + pixel-equality guard in the prototype officer simulation.',
      icon: CheckCircle2,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1c2e]/60 p-4 backdrop-blur-xs dark:bg-slate-950/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="arch-modal-title"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[#bccac0]/70 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#85f8c4]/60 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#002114] dark:bg-emerald-950 dark:text-emerald-300">
              <Sparkles className="h-3 w-3 text-[#006948] dark:text-emerald-400" />
              System Architecture &amp; Verification Pipeline
            </span>
            <h2
              id="arch-modal-title"
              className="mt-2 font-display text-lg font-extrabold text-[#0d1c2e] dark:text-white"
            >
              &ldquo;Gemini proposes. The citizen confirms. CivicSignal records.&rdquo;
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close architecture modal"
            className="rounded-xl border border-[#bccac0]/60 p-1.5 text-[#545f73] hover:bg-[#eff4ff] hover:text-[#0d1c2e] dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {stages.map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.step}
                className="rounded-xl border border-[#d5e3fc] bg-[#f8f9ff] p-3.5 dark:border-slate-800 dark:bg-slate-950/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d1c2e] dark:text-slate-100">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#006948] font-mono text-[11px] text-white dark:bg-emerald-600">
                      {stage.step}
                    </span>
                    <Icon className="h-3.5 w-3.5 text-[#006948] dark:text-emerald-400" />
                  </span>
                  <span className="max-w-[160px] truncate rounded-full bg-[#eff4ff] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3c475a] dark:bg-slate-800 dark:text-cyan-300">
                    {stage.badge}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-[#0d1c2e] dark:text-white">
                  {stage.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#545f73] dark:text-slate-400">
                  {stage.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-[#68dba9]/70 bg-[#85f8c4]/30 p-3.5 text-xs text-[#002114] dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <strong className="font-bold">Independent Prototype Notice:</strong> CivicSignal is not
          affiliated with BBMP/GBA and does not transmit reports to government portals. Department
          suggestions are deterministic Python mappings.
        </div>
      </div>
    </div>
  );
}
