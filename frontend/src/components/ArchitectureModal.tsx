import { useEffect } from 'react';
import { CheckCircle2, Cpu, Lock, ShieldCheck, Sparkles, X } from 'lucide-react';

interface ArchitectureModalProps {
  open: boolean;
  onClose: () => void;
}

const PIPELINE_STAGES = [
  {
    step: '01',
    title: 'Privacy & Spatial Guard',
    badge: 'Pillow + Haversine',
    description:
      'Auto-strips EXIF GPS metadata from every upload and checks a 100m / 7-day duplicate radius.',
    icon: Lock,
  },
  {
    step: '02',
    title: 'Stage 1 Gate (gemini-decision-1)',
    badge: 'v1beta Decisions API',
    description:
      'Blocks selfies, indoor photos, and non-civic spam before full multimodal inference.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Stage 2 Multimodal (gemini-4-hydrogen)',
    badge: 'Structured JSON',
    description:
      'Fuses street photo + Kannada/Hindi/Tamil/English voice/text into category, severity, and department.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Closed-Loop Resolution Audit',
    badge: 'VERIFIED_FIXED',
    description:
      'Compares Before vs. After photos with Gemini 4 to verify real repairs before resolving.',
    icon: CheckCircle2,
  },
];

export function ArchitectureModal({ open, onClose }: ArchitectureModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1c2e]/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="arch-modal-title"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[#bccac0]/70 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#85f8c4]/60 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#002114]">
              <Sparkles className="h-3 w-3 text-[#006948]" />
              How It Works &amp; Architecture
            </span>
            <h2
              id="arch-modal-title"
              className="mt-2 font-display text-lg font-extrabold text-[#0d1c2e]"
            >
              &ldquo;Gemini proposes. The citizen confirms. CivicSignal records.&rdquo;
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close architecture modal"
            className="rounded-xl border border-[#bccac0]/60 p-1.5 text-[#545f73] hover:bg-[#eff4ff] hover:text-[#0d1c2e]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PIPELINE_STAGES.map((stage) => {
            const Icon = stage.icon;
            return (
              <div
                key={stage.step}
                className="rounded-xl border border-[#d5e3fc] bg-[#f8f9ff] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d1c2e]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#006948] font-mono text-[11px] text-white">
                      {stage.step}
                    </span>
                    <Icon className="h-3.5 w-3.5 text-[#006948]" />
                  </span>
                  <span className="rounded-full bg-[#eff4ff] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3c475a]">
                    {stage.badge}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-bold text-[#0d1c2e]">{stage.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#545f73]">{stage.description}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-[#68dba9]/70 bg-[#85f8c4]/30 p-3.5 text-xs text-[#002114]">
          <strong className="font-bold">Judge Quick-Start Tip:</strong> Use the{' '}
          <span className="font-semibold">1-Click Judge Sandbox</span> pills inside{' '}
          <span className="font-semibold">Report Issue</span> (Sample Pothole, Sample Garbage, Test
          Spam Gate) and <span className="font-semibold">Load Sample Repaired Road</span> in{' '}
          <span className="font-semibold">Officer Triage</span> to test every AI stage instantly.
        </div>
      </div>
    </div>
  );
}
