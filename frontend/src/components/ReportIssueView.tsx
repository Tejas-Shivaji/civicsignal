import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertOctagon,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Mic,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { ApiError, analyzeEvidence, createComplaint } from '../api';
import {
  CATEGORY_LABELS,
  LANGUAGE_LABELS,
  type AnalyzeResponse,
  type Category,
  type Ticket,
} from '../types';
import { SampleBadge, SeverityBadge } from './Badges';
import { LeafletMap } from './LeafletMap';

type SampleLang = 'kn' | 'hi' | 'ta' | 'en';

const SAMPLE_LANGUAGES: { code: SampleLang; label: string }[] = [
  { code: 'kn', label: 'Kannada' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'en', label: 'English' },
];

const CATEGORY_SAMPLE_NOTES: Record<string, Record<SampleLang, string>> = {
  POTHOLE: {
    kn: 'ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಇದೆ, ವಾಹನಗಳಿಗೆ ತೊಂದರೆಯಾಗುತ್ತಿದೆ',
    hi: 'सड़क पर बड़ा गड्ढा है और पानी भर गया है',
    ta: 'சாலையில் பெரிய பள்ளம் உள்ளது, உடனே சரி செய்யவும்',
    en: 'Deep pothole near main junction causing traffic slowdown',
  },
  GARBAGE: {
    kn: 'ರಸ್ತೆ ಬದಿಯಲ್ಲಿ ಕಸದ ರಾಶಿ ತುಂಬಿ ದುರ್ವಾಸನೆ ಬರುತ್ತಿದೆ',
    hi: 'सड़क किनारे कचरे का ढेर जमा है और बदबू आ रही है',
    ta: 'சாலையோரம் குப்பை குவிந்து சுகாதாரக் கேடு ஏற்பட்டுள்ளது',
    en: 'Overflowing roadside garbage pile needing urgent clearance',
  },
  WATER_LEAK: {
    kn: 'ಕುಡಿಯುವ ನೀರಿನ ಪೈಪ್ ಒಡೆದು ರಸ್ತೆಗೆ ನೀರು ಹರಿಯುತ್ತಿದೆ',
    hi: 'पानी की पाइपलाइन फट गई है और सड़क पर पानी बह रहा है',
    ta: 'குடிநீர் குழாய் உடைந்து சாலையில் தண்ணீர் வீணாகிறது',
    en: 'Burst water pipe leaking clean water onto the street',
  },
  STREETLIGHT: {
    kn: 'ಬೀದಿ ದೀಪಗಳು ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತಿಲ್ಲ, ರಾತ್ರಿ ಕತ್ತಲೆಯಾಗಿದೆ',
    hi: 'स्ट्रीट लाइट खराब है और रात में सड़क पर अंधेरा रहता है',
    ta: 'தெருவிளக்கு எரியாததால் இரவில் சாலையில் இருட்டாக உள்ளது',
    en: 'Broken streetlights leaving the pedestrian stretch dark at night',
  },
  DRAINAGE: {
    kn: 'ಚರಂಡಿ ಕಟ್ಟಿಕೊಂಡು ರಸ್ತೆಯಲ್ಲಿ ಕೊಳಚೆ ನೀರು ನಿಂತಿದೆ',
    hi: 'नाली जाम होने से सड़क पर गंदा पानी भर गया है',
    ta: 'வடிகால் அடைப்பால் சாலையில் கழிவுநீர் தேங்கியுள்ளது',
    en: 'Blocked stormwater drain causing sewage/waterlogging on the road',
  },
  OTHER_CIVIC: {
    kn: 'ಮರದ ಕೊಂಬೆ ಮತ್ತು ಒಡೆದ ಕಾಂಕ್ರೀಟ್ ಪಾದಚಾರಿ ಮಾರ್ಗವನ್ನು ತಡೆದಿದೆ',
    hi: 'टूटी हुई कंक्रीट स्लैब और गिरी हुई पेड़ की टहनी फुटपाथ को रोक रही है',
    ta: 'விழுந்த மரக்கிளை மற்றும் உடைந்த கான்கிரீட் நடைபாதையை மறித்துள்ளது',
    en: 'Fallen tree branch and broken concrete slab blocking pedestrian footpath',
  },
  DEFAULT: {
    kn: 'ಸಾರ್ವಜನಿಕ ಸ್ಥಳದಲ್ಲಿ ನಾಗರಿಕ ಸಮಸ್ಯೆ ಕಂಡುಬಂದಿದೆ, ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ',
    hi: 'सार्वजनिक स्थान पर नागरिक समस्या है, कृपया शीघ्र जांच करें',
    ta: 'பொது இடத்தில் குடிமைப் பிரச்சனை உள்ளது, விரைந்து சரி செய்யவும்',
    en: 'Civic infrastructure issue observed at this public location, please inspect',
  },
};

const LANGUAGE_NAMES: Record<string, string> = {
  kn: 'Kannada',
  hi: 'Hindi',
  ta: 'Tamil',
  en: 'English',
  other: 'Other',
};

const MAX_RECORDING_SECONDS = 30;
const PREFERRED_AUDIO_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
];

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.min(MAX_RECORDING_SECONDS, seconds));
  return `0:${String(s).padStart(2, '0')}`;
}

const HINT_CATEGORIES: Category[] = [
  'POTHOLE',
  'GARBAGE',
  'WATER_LEAK',
  'STREETLIGHT',
  'DRAINAGE',
  'OTHER_CIVIC',
];

interface ReportIssueViewProps {
  onSubmitted: (ticket: Ticket) => void;
  onNavigateFeed: () => void;
}

export function ReportIssueView({ onSubmitted, onNavigateFeed }: ReportIssueViewProps) {
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [citizenText, setCitizenText] = useState('');
  const [categoryHint, setCategoryHint] = useState<string>('');
  const [activeSampleCategory, setActiveSampleCategory] = useState<Category | ''>('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [locationSource, setLocationSource] = useState<'GPS' | 'MAP_PIN' | 'SAMPLE_PRESET' | null>(
    null,
  );
  const [readableAddress, setReadableAddress] = useState('');
  const [sampleLocationLabel, setSampleLocationLabel] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [receipt, setReceipt] = useState<Ticket | null>(null);
  const [copied, setCopied] = useState(false);
  const [traceOpen, setTraceOpen] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const analyzingRef = useRef(false);
  const submittingRef = useRef(false);
  const previewUrlRef = useRef<string | null>(null);

  const replacePhotoPreview = (nextUrl: string | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = nextUrl;
    setPhotoPreview(nextUrl);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError('Voice recording is not supported in this browser. You can type your note instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const supportedMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? PREFERRED_AUDIO_MIMES.find((m) => MediaRecorder.isTypeSupported(m))
          : undefined;
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        const mime = recorder.mimeType || supportedMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (blob.size > 0) setAudioBlob(blob);
        setIsRecording(false);
      };
      mediaRecorderRef.current = recorder;
      setAudioBlob(null);
      setRecordingSeconds(0);
      setIsRecording(true);
      recorder.start();
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => {
          const next = s + 1;
          if (next >= MAX_RECORDING_SECONDS) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
              mediaRecorderRef.current.stop();
            }
            return MAX_RECORDING_SECONDS;
          }
          return next;
        });
      }, 1000);
    } catch (err) {
      setIsRecording(false);
      setMicError(
        err instanceof Error
          ? `Microphone unavailable (${err.message}). Type your note below instead.`
          : 'Microphone permission denied. Type your note below instead.',
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const clearAudio = () => {
    setAudioBlob(null);
    setRecordingSeconds(0);
    setMicError(null);
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setError(null);
    setAnalysisResult(null);
    setConfirmed(false);
    setReceipt(null);
    setActiveSampleCategory('');
    setPhotoFile(file);
    if (file) {
      replacePhotoPreview(URL.createObjectURL(file));
    } else {
      replacePhotoPreview(null);
    }
  };

  const resetPhoto = () => {
    setPhotoFile(null);
    replacePhotoPreview(null);
    setAnalysisResult(null);
    setConfirmed(false);
    setActiveSampleCategory('');
    setError(null);
  };

  const loadSampleFieldCase = async (sample: {
    url: string;
    filename: string;
    note: string;
    category?: Category | '';
    lat?: number;
    lng?: number;
    address?: string;
    sampleLabel?: string;
  }) => {
    setError(null);
    setAnalysisResult(null);
    setConfirmed(false);
    setReceipt(null);
    try {
      const res = await fetch(sample.url);
      if (!res.ok) throw new Error('Failed to load sample image');
      const blob = await res.blob();
      const file = new File([blob], sample.filename, { type: blob.type || 'image/jpeg' });
      setPhotoFile(file);
      replacePhotoPreview(URL.createObjectURL(file));
      setCitizenText(sample.note);
      setActiveSampleCategory(sample.category || '');
      if (sample.lat !== undefined && sample.lng !== undefined) {
        setLat(sample.lat);
        setLng(sample.lng);
        setLocationSource('SAMPLE_PRESET');
        setSampleLocationLabel(sample.sampleLabel || null);
        setGpsStatus(null);
      }
      if (sample.address) setReadableAddress(sample.address);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load sample photo.');
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported by this browser.');
      return;
    }
    setGpsStatus('Acquiring GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        setLocationSource('GPS');
        setSampleLocationLabel(null);
        setGpsStatus(
          `GPS locked (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`,
        );
      },
      (err) => {
        setGpsStatus(`GPS error: ${err.message}. Click the map to drop a pin instead.`);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleMapPick = (pickedLat: number, pickedLng: number) => {
    setLat(pickedLat);
    setLng(pickedLng);
    setLocationSource('MAP_PIN');
    setSampleLocationLabel(null);
    setGpsStatus(null);
  };

  const handleAnalyze = async () => {
    if (analyzingRef.current) return;
    if (!photoFile) {
      setError('Please upload or capture a photo first.');
      return;
    }
    if (lat === null || lng === null || !locationSource) {
      setError('Please acquire GPS or click on the map to pin the issue location.');
      return;
    }
    analyzingRef.current = true;
    setError(null);
    setAnalyzing(true);
    setAnalysisResult(null);
    setConfirmed(false);
    try {
      const formData = new FormData();
      formData.append('photo', photoFile);
      if (audioBlob) {
        const ext = audioBlob.type.includes('mp4')
          ? 'm4a'
          : audioBlob.type.includes('ogg')
            ? 'ogg'
            : audioBlob.type.includes('wav')
              ? 'wav'
              : 'webm';
        formData.append('audio', audioBlob, `voice-note.${ext}`);
      }
      if (citizenText.trim()) formData.append('citizen_text', citizenText.trim());
      if (categoryHint) formData.append('category_hint', categoryHint);
      formData.append('lat', String(lat));
      formData.append('lng', String(lng));
      if (readableAddress.trim()) formData.append('readable_address', readableAddress.trim());

      const res = await analyzeEvidence(formData);
      setAnalysisResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      analyzingRef.current = false;
      setAnalyzing(false);
    }
  };

  const handleSubmit = async () => {
    if (submittingRef.current || !analysisResult || !confirmed) return;
    if (lat === null || lng === null || !locationSource) {
      setError('Please select a location via GPS or map pin before submitting.');
      return;
    }
    if (!readableAddress.trim()) {
      setError('Please provide a human-readable landmark or street address.');
      return;
    }
    submittingRef.current = true;
    setError(null);
    setSubmitting(true);
    try {
      const ticket = await createComplaint({
        session_id: analysisResult.session_id,
        confirmed: true,
        lat,
        lng,
        location_source: locationSource,
        readable_address: readableAddress.trim(),
      });
      setReceipt(ticket);
      onSubmitted(ticket);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 410)) {
        setAnalysisResult(null);
        setConfirmed(false);
        setError('Analysis session expired — please click Analyse Issue again.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to submit complaint.');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const copyTicketId = async (ticketId: string) => {
    await navigator.clipboard.writeText(ticketId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (receipt) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#68dba9]/60 bg-white p-6 shadow-sm dark:border-emerald-800/60 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#85f8c4] text-[#002114] dark:bg-emerald-950 dark:text-emerald-300">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0d1c2e] dark:text-white">
                Report Recorded
              </h2>
              <p className="text-sm text-[#545f73] dark:text-slate-400">
                Submission recorded in CivicSignal.
              </p>
            </div>
          </div>
          <SampleBadge isSample={receipt.is_sample} />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d5e3fc] bg-[#eff4ff] p-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#545f73]">
              Ticket ID
            </div>
            <div className="mt-0.5 font-mono text-xl font-bold text-[#0d1c2e]">
              {receipt.ticket_id}
            </div>
          </div>
          <button
            type="button"
            onClick={() => copyTicketId(receipt.ticket_id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#bccac0] bg-white px-3 py-1.5 text-sm font-semibold text-[#0d1c2e] hover:bg-[#e6eeff]"
          >
            {copied ? <Check className="h-4 w-4 text-[#006948]" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy ID'}
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-[#eff4ff]/70 p-3.5 border border-[#d5e3fc]/70">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#545f73]">
              Category &amp; Severity
            </dt>
            <dd className="mt-1 flex items-center gap-2 font-semibold text-[#0d1c2e]">
              {CATEGORY_LABELS[receipt.category]}
              <SeverityBadge severity={receipt.severity} />
            </dd>
          </div>
          <div className="rounded-xl bg-[#eff4ff]/70 p-3.5 border border-[#d5e3fc]/70">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#545f73]">
              Department &amp; Ward
            </dt>
            <dd className="mt-1 font-semibold text-[#0d1c2e]">
              {receipt.department} &bull; Ward: {receipt.ward}
            </dd>
          </div>
          <div className="rounded-xl bg-[#eff4ff]/70 p-3.5 border border-[#d5e3fc]/70 sm:col-span-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[#545f73]">
              Location ({receipt.location_source})
            </dt>
            <dd className="mt-1 font-semibold text-[#0d1c2e]">
              {receipt.readable_address} ({receipt.lat.toFixed(5)}, {receipt.lng.toFixed(5)})
            </dd>
          </div>
        </dl>

        {receipt.duplicate_flag && (
          <div className="mt-4 rounded-xl border border-[#ffb77d] bg-[#ffdcc3]/60 p-3 text-sm text-[#6e3900]">
            Flagged as possible duplicate of:{' '}
            <span className="font-mono font-bold">
              {receipt.possible_duplicate_ids.join(', ')}
            </span>{' '}
            (recorded separately for transparency, never merged).
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onNavigateFeed}
            className="inline-flex items-center gap-2 rounded-xl bg-[#006948] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#005137]"
          >
            <ExternalLink className="h-4 w-4" />
            View in Public Feed
          </button>
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              resetPhoto();
              setCitizenText('');
              setCategoryHint('');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#bccac0] bg-white px-4 py-2.5 text-sm font-semibold text-[#3c475a] hover:bg-[#eff4ff]"
          >
            Report Another Issue
          </button>
        </div>
      </div>
    );
  }

  const analysis = analysisResult?.analysis;
  const blockedRetakeOrNotCivic =
    analysis && (analysis.review_status === 'RETAKE_PHOTO' || analysis.review_status === 'NOT_CIVIC');
  const blockedManualReview = analysis && analysis.review_status === 'MANUAL_REVIEW';
  const canProceedSubmit =
    analysis &&
    analysis.can_submit &&
    (analysis.review_status === 'OK' || analysis.review_status === 'CONFIRM');

  const hasSelectedLocation = lat !== null && lng !== null && locationSource !== null;
  const outsideBengaluruBounds =
    lat !== null &&
    lng !== null &&
    (lat < 12.75 || lat > 13.2 || lng < 77.35 || lng > 77.85);
  const step1Ready = Boolean(photoFile);
  const step2Ready = Boolean(hasSelectedLocation && readableAddress.trim());
  const step3Ready = Boolean(analysis);

  return (
    <div className="space-y-4">
      {/* 3-Step Civic Progress Header */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#d5e3fc] bg-white p-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
            step1Ready
              ? 'bg-[#85f8c4]/50 text-[#002114] dark:bg-emerald-950/70 dark:text-emerald-300'
              : 'bg-[#eff4ff] text-[#545f73] dark:bg-slate-800/70 dark:text-slate-400'
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
              step1Ready
                ? 'bg-[#006948] text-white dark:bg-emerald-600'
                : 'bg-[#d5e3fc] text-[#3c475a] dark:bg-slate-700 dark:text-slate-300'
            }`}
          >
            {step1Ready ? '✓' : '1'}
          </span>
          <span className="truncate">Evidence Photo</span>
        </div>
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
            step2Ready
              ? 'bg-[#85f8c4]/50 text-[#002114] dark:bg-emerald-950/70 dark:text-emerald-300'
              : 'bg-[#eff4ff] text-[#545f73] dark:bg-slate-800/70 dark:text-slate-400'
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
              step2Ready
                ? 'bg-[#006948] text-white dark:bg-emerald-600'
                : 'bg-[#d5e3fc] text-[#3c475a] dark:bg-slate-700 dark:text-slate-300'
            }`}
          >
            {step2Ready ? '✓' : '2'}
          </span>
          <span className="truncate">Geo-Pin Location</span>
        </div>
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
            step3Ready
              ? 'bg-[#85f8c4]/50 text-[#002114] dark:bg-emerald-950/70 dark:text-emerald-300'
              : 'bg-[#eff4ff] text-[#545f73] dark:bg-slate-800/70 dark:text-slate-400'
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
              step3Ready
                ? 'bg-[#006948] text-white dark:bg-emerald-600'
                : 'bg-[#d5e3fc] text-[#3c475a] dark:bg-slate-700 dark:text-slate-300'
            }`}
          >
            {step3Ready ? '✓' : '3'}
          </span>
          <span className="truncate">Gemini &amp; Confirm</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Pane: Unified Evidence & Geo-Pin Capture */}
        <div className="lg:col-span-7">
          <section className="space-y-5 rounded-2xl border border-[#bccac0]/60 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
            {/* (a) Photo Evidence */}
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0d1c2e] dark:text-white">
                  1. Upload Photo Evidence
                </h2>
                <span className="rounded-full bg-[#eff4ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#545f73] dark:bg-slate-800 dark:text-slate-300">
                  JPEG / PNG / WebP &le; 8MB
                </span>
              </div>

              {!photoPreview ? (
                <label className="mt-2.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#bccac0] bg-[#eff4ff]/60 px-4 py-5 text-center transition hover:border-[#006948] hover:bg-[#eff4ff] dark:border-slate-700 dark:bg-slate-950/60 dark:hover:border-emerald-500/60 dark:hover:bg-slate-900">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#85f8c4] text-[#005137] dark:bg-emerald-950 dark:text-emerald-300">
                    <Camera className="h-5 w-5" />
                  </div>
                  <span className="mt-2 text-sm font-semibold text-[#0d1c2e] dark:text-white">
                    Tap to capture or choose photo
                  </span>
                  <span className="mt-0.5 text-xs text-[#545f73] dark:text-slate-400">
                    EXIF GPS metadata is automatically stripped on the server
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="mt-2.5 space-y-2">
                  <div className="relative overflow-hidden rounded-xl border border-[#d5e3fc] bg-[#eff4ff] dark:border-slate-800 dark:bg-slate-950">
                    <img
                      src={photoPreview}
                      alt="Uploaded civic issue preview"
                      className="max-h-52 w-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#545f73] dark:text-slate-400">
                    <span className="truncate font-medium">{photoFile?.name}</span>
                    <button
                      type="button"
                      onClick={resetPhoto}
                      className="inline-flex items-center gap-1 font-semibold text-[#006948] hover:underline dark:text-emerald-400"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Change photo
                    </button>
                  </div>
                </div>
              )}

              {/* Sample Field Cases Strip */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#d5e3fc] bg-[#eff4ff]/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-[#545f73] dark:text-slate-400">
                  Sample Field Cases:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void loadSampleFieldCase({
                      url: '/samples/pothole-before.jpg',
                      filename: 'pothole-before.jpg',
                      note: 'Deep waterlogged pothole on 100 Feet Road near Indiranagar metro causing two-wheeler skids',
                      category: 'POTHOLE',
                      lat: 12.9784,
                      lng: 77.6408,
                      address: '100 Feet Road, Indiranagar, Bengaluru',
                      sampleLabel: 'Sample preset location — Indiranagar, Bengaluru',
                    })
                  }
                  className="rounded-full border border-[#bccac0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0d1c2e] transition hover:border-[#006948] hover:bg-[#85f8c4]/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60"
                >
                  Road Pothole
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void loadSampleFieldCase({
                      url: '/samples/garbage-pile.jpg',
                      filename: 'garbage-pile.jpg',
                      note: 'ಕಸದ ರಾಶಿ ರಸ್ತೆ ಬದಿಯಲ್ಲಿ ತುಂಬಿದೆ — Overflowing roadside garbage pile near Jayanagar 4th Block',
                      category: 'GARBAGE',
                      lat: 12.925,
                      lng: 77.5938,
                      address: '11th Main, Jayanagar 4th Block, Bengaluru',
                      sampleLabel: 'Sample preset location — Jayanagar, Bengaluru',
                    })
                  }
                  className="rounded-full border border-[#bccac0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0d1c2e] transition hover:border-[#006948] hover:bg-[#85f8c4]/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60"
                >
                  Waste Overflow
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void loadSampleFieldCase({
                      url: '/samples/water-leak.jpg',
                      filename: 'water-leak.jpg',
                      note: 'Burst BWSSB water pipe flooding pavement near Koramangala 5th Block',
                      category: 'WATER_LEAK',
                      lat: 12.9341,
                      lng: 77.6198,
                      address: '1st Cross, Koramangala 5th Block, Bengaluru',
                      sampleLabel: 'Sample preset location — Koramangala, Bengaluru',
                    })
                  }
                  className="rounded-full border border-[#bccac0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0d1c2e] transition hover:border-[#006948] hover:bg-[#85f8c4]/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60"
                >
                  Water Leak
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void loadSampleFieldCase({
                      url: '/samples/streetlight-outage.jpg',
                      filename: 'streetlight-outage.jpg',
                      note: 'Broken streetlight pole leaving pedestrian stretch dark along Margosa Road',
                      category: 'STREETLIGHT',
                      lat: 13.0031,
                      lng: 77.5643,
                      address: 'Margosa Road 8th Cross, Malleshwaram, Bengaluru',
                      sampleLabel: 'Sample preset location — Malleshwaram, Bengaluru',
                    })
                  }
                  className="rounded-full border border-[#bccac0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0d1c2e] transition hover:border-[#006948] hover:bg-[#85f8c4]/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60"
                >
                  Streetlight
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void loadSampleFieldCase({
                      url: '/samples/drainage-waterlogging.jpg',
                      filename: 'drainage-waterlogging.jpg',
                      note: 'Clogged stormwater drain overflowing onto Outer Ring Road service lane',
                      category: 'DRAINAGE',
                      lat: 12.926,
                      lng: 77.6762,
                      address: 'ORR Service Lane, Bellandur, Bengaluru',
                      sampleLabel: 'Sample preset location — Bellandur, Bengaluru',
                    })
                  }
                  className="rounded-full border border-[#bccac0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0d1c2e] transition hover:border-[#006948] hover:bg-[#85f8c4]/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60"
                >
                  Drainage
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void loadSampleFieldCase({
                      url: '/samples/other-hazard.jpg',
                      filename: 'other-hazard.jpg',
                      note: 'Fallen tree branch and broken concrete slab blocking footpath near Varthur Kodi',
                      category: 'OTHER_CIVIC',
                      lat: 12.9645,
                      lng: 77.7528,
                      address: 'Varthur Kodi Circle, Whitefield, Bengaluru',
                      sampleLabel: 'Sample preset location — Whitefield, Bengaluru',
                    })
                  }
                  className="rounded-full border border-[#bccac0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0d1c2e] transition hover:border-[#006948] hover:bg-[#85f8c4]/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60"
                >
                  Other Hazard
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void loadSampleFieldCase({
                      url: '/samples/non-civic-fan.jpg',
                      filename: 'non-civic-fan.jpg',
                      note: 'Testing Stage 1 non-civic filter',
                      lat: 12.9716,
                      lng: 77.5946,
                      address: 'Sample Indoor Test Location, Bengaluru',
                      sampleLabel: 'Sample preset location — Bengaluru Test',
                    })
                  }
                  className="rounded-full border border-[#ba1a1a]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#93000a] transition hover:bg-[#ffdad6]/60 dark:border-red-800/60 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-950/60"
                >
                  Non-Civic Filter
                </button>
              </div>
            </div>

            {/* (b) Inline Interactive Bengaluru Map + Location */}
            <div className="border-t border-[#eff4ff] pt-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#0d1c2e] dark:text-white">
                  2. Pin Issue Location
                </h2>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      locationSource === 'GPS'
                        ? 'bg-[#85f8c4] text-[#002114] dark:bg-emerald-950 dark:text-emerald-300'
                        : locationSource
                          ? 'bg-[#eff4ff] text-[#3c475a] dark:bg-slate-800 dark:text-slate-300'
                          : 'bg-[#ffdcc3]/70 text-[#6e3900] dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {locationSource ? `Source: ${locationSource}` : 'Location Unselected'}
                  </span>
                  <button
                    type="button"
                    onClick={handleUseGps}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#233144] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0d1c2e] dark:bg-slate-800 dark:hover:bg-slate-700"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    Use Current GPS
                  </button>
                </div>
              </div>

              <p className="mt-1 text-xs text-[#545f73] dark:text-slate-400">
                {hasSelectedLocation
                  ? `Selected pin (${locationSource}): ${lat!.toFixed(5)}, ${lng!.toFixed(5)}`
                  : 'No pin selected yet. Acquire GPS or click anywhere on the Bengaluru map to set the exact issue location.'}
              </p>
              {sampleLocationLabel && (
                <p className="mt-1 text-xs font-semibold text-[#8d4b00] dark:text-amber-300">
                  {sampleLocationLabel}
                </p>
              )}
              {outsideBengaluruBounds && (
                <p className="mt-1.5 rounded-lg border border-[#ffb77d] bg-[#ffdcc3]/60 px-2.5 py-1.5 text-xs font-medium text-[#6e3900] dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
                  Coordinates are outside Bengaluru city bounds. You may still submit if this is a
                  valid nearby civic report.
                </p>
              )}
              {gpsStatus && (
                <p className="mt-1 text-xs font-semibold text-[#006948] dark:text-emerald-400">
                  {gpsStatus}
                </p>
              )}

              <div className="mt-2.5 overflow-hidden rounded-xl border border-[#d5e3fc] dark:border-slate-800">
                <LeafletMap
                  mode="picker"
                  pickedLat={lat}
                  pickedLng={lng}
                  onPickLocation={handleMapPick}
                  heightClass="h-56"
                />
              </div>

              <div className="mt-2.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#545f73] dark:text-slate-400">
                  Landmark / Street Address
                </label>
                <div className="relative mt-1">
                  <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6d7a72] dark:text-slate-500" />
                  <input
                    type="text"
                    value={readableAddress}
                    onChange={(e) => setReadableAddress(e.target.value)}
                    placeholder="e.g. 100 Feet Road near CMH Signal, Indiranagar"
                    className="w-full rounded-xl border border-[#bccac0] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#006948] focus:outline-none focus:ring-2 focus:ring-[#006948]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            {/* (c) Citizen Note + Voice-to-Triage + Run CTA */}
            <div className="border-t border-[#eff4ff] pt-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-sm font-semibold text-[#0d1c2e] dark:text-white">
                  Citizen Note (Optional, any language)
                </label>
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#006948]/30 bg-[#eff4ff] px-3 py-1 text-xs font-semibold text-[#005137] transition hover:bg-[#dce9ff] dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    Record Voice Note
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#ba1a1a]/40 bg-[#ffdad6] px-3 py-1 text-xs font-bold text-[#93000a] dark:border-red-800/60 dark:bg-red-950/70 dark:text-red-300"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#ba1a1a] animate-ping" />
                    <Square className="h-3 w-3 fill-current" />
                    Recording {formatTimer(recordingSeconds)} / 0:{MAX_RECORDING_SECONDS} &bull; Stop
                  </button>
                )}
              </div>

              {audioBlob && !isRecording && (
                <div className="mt-2 flex items-center justify-between rounded-xl border border-[#68dba9]/70 bg-[#85f8c4]/40 px-3 py-1.5 text-xs font-semibold text-[#002114] dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Mic className="h-3.5 w-3.5 text-[#005137] dark:text-emerald-400" />
                    Voice note attached ({recordingSeconds}s)
                  </span>
                  <button
                    type="button"
                    onClick={clearAudio}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-[#93000a] hover:bg-white dark:bg-slate-900 dark:text-red-300"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove / Re-record
                  </button>
                </div>
              )}

              {micError && (
                <p className="mt-1.5 rounded-lg border border-[#ffb77d] bg-[#ffdcc3]/60 px-2.5 py-1.5 text-xs font-medium text-[#6e3900] dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
                  {micError}
                </p>
              )}

              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SAMPLE_LANGUAGES.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => {
                      const key = categoryHint || activeSampleCategory || 'DEFAULT';
                      const notes = CATEGORY_SAMPLE_NOTES[key] || CATEGORY_SAMPLE_NOTES.DEFAULT;
                      setCitizenText(notes[s.code]);
                    }}
                    className="rounded-full border border-[#d5e3fc] bg-[#eff4ff] px-2.5 py-1 text-xs font-medium text-[#3c475a] hover:border-[#006948]/50 hover:bg-[#dce9ff] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    {s.label} sample
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                value={citizenText}
                onChange={(e) => setCitizenText(e.target.value)}
                placeholder="Describe the issue in Kannada, Hindi, Tamil, or English..."
                className="mt-2 w-full rounded-xl border border-[#bccac0] bg-white px-3 py-2 text-sm focus:border-[#006948] focus:outline-none focus:ring-2 focus:ring-[#006948]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#545f73] dark:text-slate-400">
                    Category Hint (Optional)
                  </label>
                  <select
                    value={categoryHint}
                    onChange={(e) => setCategoryHint(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#bccac0] bg-white px-3 py-2 text-sm focus:border-[#006948] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">Auto-classify with Gemini</option>
                    {HINT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={analyzing || !photoFile || !hasSelectedLocation}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#006948] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#005137] disabled:cursor-not-allowed disabled:bg-[#d5e0f8] disabled:text-[#586377] dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {audioBlob
                        ? 'Analyzing photo & voice with Gemini...'
                        : 'Analyzing photo with Gemini...'}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-[#85f8c4]" />
                      Run Gemini Triage
                    </>
                  )}
                </button>
              </div>

              {error && (
                <div className="mt-3 rounded-xl border border-[#ba1a1a]/30 bg-[#ffdad6] p-3 text-sm font-semibold text-[#93000a] dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-300">
                  {error}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Pane: Live AI Triage & Telemetry Console */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-[#bccac0]/60 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <h2 className="font-display text-base font-bold text-[#0d1c2e] dark:text-white">
              3. Live AI Triage &amp; Telemetry Console
            </h2>

            {!analysis ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-dashed border-[#bccac0] bg-[#eff4ff]/70 p-4 text-xs text-[#545f73] dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-400">
                  <div className="flex items-center gap-2 font-bold text-[#0d1c2e] dark:text-white">
                    <Upload className="h-4 w-4 text-[#006948] dark:text-emerald-400" />
                    Pre-Flight Readiness Checklist
                  </div>
                  <ul className="mt-2.5 space-y-2">
                    <li className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          step1Ready ? 'bg-[#006948] dark:bg-emerald-400' : 'bg-[#bccac0] dark:bg-slate-700'
                        }`}
                      />
                      <span className={step1Ready ? 'font-semibold text-[#0d1c2e] dark:text-slate-200' : ''}>
                        Street photo attached (EXIF GPS stripped on upload)
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          readableAddress.trim()
                            ? 'bg-[#006948] dark:bg-emerald-400'
                            : 'bg-[#bccac0] dark:bg-slate-700'
                        }`}
                      />
                      <span
                        className={
                          readableAddress.trim() ? 'font-semibold text-[#0d1c2e] dark:text-slate-200' : ''
                        }
                      >
                        Bengaluru geo-pin &amp; landmark set
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          audioBlob || citizenText.trim()
                            ? 'bg-[#006948] dark:bg-emerald-400'
                            : 'bg-[#bccac0] dark:bg-slate-700'
                        }`}
                      />
                      <span>
                        Optional multilingual voice/text note{' '}
                        {audioBlob ? '(voice attached)' : citizenText.trim() ? '(note attached)' : ''}
                      </span>
                    </li>
                  </ul>
                </div>
                <p className="text-center text-xs text-[#545f73] dark:text-slate-500">
                  Attach a photo, pin a location, and click <strong>Run Gemini Triage</strong> to
                  inspect the structured proposal and pipeline trace.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {/* Model & Gate Badges */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#eff4ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#3c475a] dark:bg-slate-800 dark:text-slate-300">
                    <Cpu className="h-3 w-3 text-[#006948] dark:text-emerald-400" />
                    {analysis.model_used || 'gemini'}
                  </span>
                  {analysis.decision_gated && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#85f8c4]/70 px-2.5 py-0.5 text-[11px] font-bold text-[#002114] dark:bg-emerald-950 dark:text-emerald-300">
                      Decisions API Gated
                    </span>
                  )}
                  <span className="rounded-full bg-[#d5e0f8] px-2.5 py-0.5 text-[11px] font-semibold text-[#3c475a] dark:bg-slate-800 dark:text-cyan-300">
                    {LANGUAGE_LABELS[analysis.detected_language]}
                  </span>
                </div>

                {analysis.voice_transcript && (
                  <div className="rounded-xl border border-[#68dba9]/70 bg-[#85f8c4]/30 p-3 text-xs text-[#002114] dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <div className="flex items-center gap-1.5 font-bold">
                      <Mic className="h-3.5 w-3.5 text-[#006948] dark:text-emerald-400" />
                      Voice Transcript (Detected:{' '}
                      {LANGUAGE_NAMES[analysis.detected_language] || analysis.detected_language})
                    </div>
                    <p className="mt-1 leading-relaxed text-[#0d1c2e] dark:text-slate-200">
                      &ldquo;{analysis.voice_transcript}&rdquo;
                    </p>
                  </div>
                )}

                {/* Category, Severity, Department */}
                <div className="space-y-2.5 rounded-xl border border-[#d5e3fc] bg-[#eff4ff]/80 p-4 dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#0d1c2e] dark:text-white">
                      {CATEGORY_LABELS[analysis.category]}
                    </span>
                    <SeverityBadge severity={analysis.severity} />
                  </div>
                  <div className="text-xs text-[#545f73] dark:text-slate-400">
                    Suggested Department:{' '}
                    <span className="font-semibold text-[#0d1c2e] dark:text-slate-200">
                      {analysis.department}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#3d4a42] dark:text-slate-300">
                    {analysis.summary_en}
                  </p>
                  {analysis.severity_reason && (
                    <div className="rounded-lg border border-[#d5e3fc]/80 bg-white/70 px-3 py-2 text-xs text-[#3d4a42] dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                      <strong className="text-[#0d1c2e] dark:text-white">Severity Reason:</strong>{' '}
                      {analysis.severity_reason}
                    </div>
                  )}

                  {/* Confidence bar */}
                  <div>
                    <div className="flex justify-between text-xs text-[#545f73]">
                      <span className="font-medium">AI Confidence</span>
                      <span className="font-bold text-[#0d1c2e]">
                        {Math.round(analysis.confidence * 100)}%
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#d5e3fc]">
                      <div
                        className={`h-full rounded-full ${
                          analysis.confidence >= 0.75
                            ? 'bg-[#006948]'
                            : analysis.confidence >= 0.55
                              ? 'bg-[#8d4b00]'
                              : 'bg-[#ba1a1a]'
                        }`}
                        style={{ width: `${Math.round(analysis.confidence * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Guard: RETAKE_PHOTO or NOT_CIVIC */}
                {blockedRetakeOrNotCivic && (
                  <div className="rounded-xl border border-[#ba1a1a]/30 bg-[#ffdad6] p-4 text-sm text-[#93000a]">
                    <div className="flex items-center gap-2 font-bold">
                      <AlertOctagon className="h-4 w-4 text-[#ba1a1a]" />
                      Submission Blocked ({analysis.review_status})
                    </div>
                    <p className="mt-1 text-xs">
                      {analysis.retake_reason ||
                        'Photo does not show a valid municipal civic issue or lacks clarity.'}
                    </p>
                    <button
                      type="button"
                      onClick={resetPhoto}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#ba1a1a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#93000a]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Upload Another Photo
                    </button>
                  </div>
                )}

                {/* Guard: MANUAL_REVIEW */}
                {blockedManualReview && (
                  <div className="rounded-xl border border-[#ffb77d] bg-[#ffdcc3] p-4 text-sm text-[#6e3900]">
                    <div className="flex items-center gap-2 font-bold">
                      <ShieldAlert className="h-4 w-4 text-[#8d4b00]" />
                      Low Confidence — Auto-Submit Blocked
                    </div>
                    <p className="mt-1 text-xs">
                      Confidence is below 55%. Please upload a clearer, closer photo of the issue.
                    </p>
                    <button
                      type="button"
                      onClick={resetPhoto}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#8d4b00] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6e3900]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Upload Another Photo
                    </button>
                  </div>
                )}

                {/* Guard: OK or CONFIRM */}
                {canProceedSubmit &&
                  (() => {
                    const nearbyDups = analysisResult.nearby_duplicates?.length
                      ? analysisResult.nearby_duplicates
                      : analysisResult.duplicates_preview;
                    const primaryDupId =
                      analysisResult.possible_duplicate_of || nearbyDups[0]?.ticket_id || null;
                    return (
                      <div className="space-y-3">
                        {nearbyDups.length > 0 && (
                          <div className="rounded-xl border border-[#ffb77d] bg-[#ffdcc3]/70 p-3 text-xs text-[#6e3900] dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300">
                            <div className="font-bold">
                              Possible Duplicate of{' '}
                              <span className="font-mono">{primaryDupId}</span> ({nearbyDups.length}{' '}
                              match{nearbyDups.length > 1 ? 'es' : ''} within 100m, 7 days)
                            </div>
                            <p className="mt-1">
                              CivicSignal will still record your report separately for public
                              transparency.
                            </p>
                            <ul className="mt-1.5 space-y-1">
                              {nearbyDups.map((d) => (
                                <li key={d.ticket_id}>
                                  <span className="font-mono font-semibold">{d.ticket_id}</span>{' '}
                                  &bull; {d.distance_m}m away &bull; {d.status}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#d5e3fc] bg-[#eff4ff] p-3 text-xs font-medium text-[#0d1c2e] dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-200">
                          <input
                            type="checkbox"
                            checked={confirmed}
                            onChange={(e) => setConfirmed(e.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-[#bccac0] accent-[#006948]"
                          />
                          <span>I confirm this civic issue and location are accurate</span>
                        </label>

                        <button
                          type="button"
                          onClick={handleSubmit}
                          disabled={!confirmed || submitting}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#006948] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#005137] disabled:cursor-not-allowed disabled:bg-[#d5e0f8] disabled:text-[#586377] dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Recording Report...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-4 w-4" />
                              Confirm &amp; Publish Report
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })()}

                {analysisResult.pipeline_trace && (
                  <div className="rounded-xl border border-[#bccac0]/70 bg-[#f8f9ff] text-xs dark:border-slate-800 dark:bg-slate-950">
                    <button
                      type="button"
                      onClick={() => setTraceOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left font-medium text-[#0d1c2e] hover:bg-[#eff4ff]/70 dark:text-slate-200 dark:hover:bg-slate-900"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] truncate">
                        <Zap className="h-3.5 w-3.5 shrink-0 text-[#006948] dark:text-emerald-400" />
                        <span>
                          {analysisResult.pipeline_trace.total_latency_ms.toLocaleString()}ms &middot;{' '}
                          {analysisResult.pipeline_trace.stage1_gate_model} &rarr;{' '}
                          {analysisResult.pipeline_trace.stage2_triage_model} &middot; EXIF Stripped{' '}
                          {analysisResult.pipeline_trace.exif_stripped ? '✓' : '✗'}
                        </span>
                      </span>
                      {traceOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#545f73]" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#545f73]" />
                      )}
                    </button>
                    {traceOpen && (
                      <div className="border-t border-[#d5e3fc] bg-[#0f172a] px-3.5 py-3 font-mono text-[11px] leading-relaxed text-[#e2e8f0] rounded-b-xl space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#68dba9] mb-1">
                          Under the Hood: Gemini Pipeline Trace
                        </div>
                        <div>
                          <span className="text-[#94a3b8]">Privacy:</span> EXIF GPS Metadata Stripped{' '}
                          {analysisResult.pipeline_trace.exif_stripped ? '✓' : '✗'}
                        </div>
                        <div>
                          <span className="text-[#94a3b8]">Stage 1 Gate:</span>{' '}
                          {analysisResult.pipeline_trace.stage1_gate_model} [
                          {analysisResult.pipeline_trace.stage1_status || 'UNAVAILABLE'}] &rarr;{' '}
                          {analysisResult.pipeline_trace.stage1_verdict} (
                          {analysisResult.pipeline_trace.stage1_latency_ms} ms)
                        </div>
                        <div>
                          <span className="text-[#94a3b8]">Stage 2 Multimodal:</span>{' '}
                          {analysisResult.pipeline_trace.stage2_triage_model} [
                          {analysisResult.pipeline_trace.modalities_used
                            .map((m) => m.charAt(0).toUpperCase() + m.slice(1))
                            .join(' + ')}
                          ] ({analysisResult.pipeline_trace.stage2_latency_ms} ms)
                        </div>
                        <div>
                          <span className="text-[#94a3b8]">Department Routing:</span>{' '}
                          Deterministic Python mapping
                        </div>
                        <div>
                          <span className="text-[#94a3b8]">Spatial Engine:</span>{' '}
                          {analysisResult.pipeline_trace.spatial_dedup_checked
                            ? `100m / 7-day radius checked → ${analysisResult.pipeline_trace.nearby_duplicates_found} nearby matches`
                            : 'Skipped (unsubmittable or no coordinates)'}
                        </div>
                        <div className="pt-1 border-t border-white/10 text-[#68dba9]">
                          Total Pipeline Latency: {analysisResult.pipeline_trace.total_latency_ms} ms
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
