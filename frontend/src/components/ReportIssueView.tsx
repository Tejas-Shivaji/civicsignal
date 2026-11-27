import { useState, type ChangeEvent } from 'react';
import {
  AlertOctagon,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { analyzeEvidence, createComplaint } from '../api';
import {
  CATEGORY_LABELS,
  LANGUAGE_LABELS,
  type AnalyzeResponse,
  type Category,
  type Ticket,
} from '../types';
import { SampleBadge, SeverityBadge } from './Badges';
import { LeafletMap } from './LeafletMap';

const MULTILINGUAL_SAMPLES = [
  { label: 'Kannada', text: 'ರಸ್ತೆಯಲ್ಲಿ ದೊಡ್ಡ ಗುಂಡಿ ಇದೆ, ವಾಹನಗಳಿಗೆ ತೊಂದರೆಯಾಗುತ್ತಿದೆ' },
  { label: 'Hindi', text: 'सड़क पर बड़ा गड्ढा है और पानी भर गया है' },
  { label: 'Tamil', text: 'சாலையில் பெரிய பள்ளம் உள்ளது, உடனே சரி செய்யவும்' },
  { label: 'English', text: 'Deep pothole near main junction causing traffic slowdown' },
];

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
  const [lat, setLat] = useState(12.9716);
  const [lng, setLng] = useState(77.5946);
  const [locationSource, setLocationSource] = useState<'GPS' | 'MANUAL'>('MANUAL');
  const [readableAddress, setReadableAddress] = useState('MG Road Junction, Bengaluru');
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [receipt, setReceipt] = useState<Ticket | null>(null);
  const [copied, setCopied] = useState(false);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setError(null);
    setAnalysisResult(null);
    setConfirmed(false);
    setReceipt(null);
    setPhotoFile(file);
    if (file) {
      const url = URL.createObjectURL(file);
      setPhotoPreview(url);
    } else {
      setPhotoPreview(null);
    }
  };

  const resetPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setAnalysisResult(null);
    setConfirmed(false);
    setError(null);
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
        setGpsStatus(`GPS locked (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`);
      },
      (err) => {
        setGpsStatus(`GPS error: ${err.message}. Click map to drop pin instead.`);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleMapPick = (pickedLat: number, pickedLng: number) => {
    setLat(pickedLat);
    setLng(pickedLng);
    setLocationSource('MANUAL');
    setGpsStatus(null);
  };

  const handleAnalyze = async () => {
    if (!photoFile) {
      setError('Please upload or capture a photo first.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    setAnalysisResult(null);
    setConfirmed(false);
    try {
      const formData = new FormData();
      formData.append('photo', photoFile);
      if (citizenText.trim()) formData.append('citizen_text', citizenText.trim());
      if (categoryHint) formData.append('category_hint', categoryHint);
      formData.append('lat', String(lat));
      formData.append('lng', String(lng));

      const res = await analyzeEvidence(formData);
      setAnalysisResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async () => {
    if (!analysisResult || !confirmed) return;
    if (!readableAddress.trim()) {
      setError('Please provide a human-readable landmark or street address.');
      return;
    }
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
      setError(err instanceof Error ? err.message : 'Failed to submit complaint.');
    } finally {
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
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Report Recorded</h2>
              <p className="text-sm text-slate-600">Immutable public record created.</p>
            </div>
          </div>
          <SampleBadge isSample={receipt.is_sample} />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Ticket ID
            </div>
            <div className="mt-0.5 font-mono text-xl font-bold text-slate-900">
              {receipt.ticket_id}
            </div>
          </div>
          <button
            type="button"
            onClick={() => copyTicketId(receipt.ticket_id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy ID'}
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">Category &amp; Severity</dt>
            <dd className="mt-1 flex items-center gap-2 font-medium text-slate-900">
              {CATEGORY_LABELS[receipt.category]}
              <SeverityBadge severity={receipt.severity} />
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">Department &amp; Ward</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {receipt.department} &bull; Ward: {receipt.ward}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 sm:col-span-2">
            <dt className="text-xs text-slate-500">Location ({receipt.location_source})</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {receipt.readable_address} ({receipt.lat.toFixed(5)}, {receipt.lng.toFixed(5)})
            </dd>
          </div>
        </dl>

        {receipt.duplicate_flag && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Flagged as possible duplicate of:{' '}
            <span className="font-mono font-semibold">
              {receipt.possible_duplicate_ids.join(', ')}
            </span>{' '}
            (recorded separately for transparency, never merged).
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onNavigateFeed}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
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
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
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

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left column: Evidence & Location */}
      <div className="space-y-5 lg:col-span-7">
        {/* Step 1: Photo */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">1. Upload Photo Evidence</h2>
            <span className="text-xs text-slate-500">JPEG / PNG / WebP &le; 8MB</span>
          </div>

          {!photoPreview ? (
            <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center transition hover:border-blue-400 hover:bg-blue-50/40">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                <Camera className="h-6 w-6" />
              </div>
              <span className="mt-3 text-sm font-semibold text-slate-800">
                Tap to capture or choose photo
              </span>
              <span className="mt-1 text-xs text-slate-500">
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
            <div className="mt-3 space-y-3">
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img
                  src={photoPreview}
                  alt="Uploaded civic issue preview"
                  className="max-h-64 w-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="truncate font-medium">{photoFile?.name}</span>
                <button
                  type="button"
                  onClick={resetPhoto}
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Change photo
                </button>
              </div>
            </div>
          )}

          {/* Multilingual Note */}
          <div className="mt-4">
            <label className="block text-sm font-semibold text-slate-800">
              Citizen Note (Optional, any language)
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {MULTILINGUAL_SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setCitizenText(s.text)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50"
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
              className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="mt-3">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Category Hint (Optional, unverified)
            </label>
            <select
              value={categoryHint}
              onChange={(e) => setCategoryHint(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="">Let Gemini classify automatically</option>
              {HINT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Step 2: Location */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">2. Pin Issue Location</h2>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  locationSource === 'GPS'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Source: {locationSource}
              </span>
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Crosshair className="h-3.5 w-3.5" />
                Use Current GPS
              </button>
            </div>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Click anywhere on the Bengaluru map to drop a pin ({lat.toFixed(5)}, {lng.toFixed(5)}).
          </p>
          {gpsStatus && <p className="mt-1 text-xs font-medium text-blue-700">{gpsStatus}</p>}

          <div className="mt-3">
            <LeafletMap
              mode="picker"
              pickedLat={lat}
              pickedLng={lng}
              onPickLocation={handleMapPick}
              heightClass="h-64"
            />
          </div>

          <div className="mt-3">
            <label className="block text-sm font-semibold text-slate-800">
              Landmark / Street Address
            </label>
            <div className="relative mt-1">
              <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={readableAddress}
                onChange={(e) => setReadableAddress(e.target.value)}
                placeholder="e.g. 100 Feet Road near CMH Signal, Indiranagar"
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={analyzing || !photoFile}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {analyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing Evidence with Gemini...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Analyze Evidence with Gemini
            </>
          )}
        </button>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800">
            {error}
          </div>
        )}
      </div>

      {/* Right column: AI Proposal & Citizen Confirmation */}
      <div className="lg:col-span-5">
        <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">3. Gemini Proposal &amp; Review</h2>

          {!analysis ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
              <Upload className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2">
                Upload a photo, set location, and run Gemini analysis to review the structured
                proposal before submitting.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {/* Model & Gate Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  <Cpu className="h-3 w-3" />
                  {analysis.model_used || 'gemini'}
                </span>
                {analysis.decision_gated && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                    Decisions API Gated
                  </span>
                )}
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {LANGUAGE_LABELS[analysis.detected_language]}
                </span>
              </div>

              {/* Category, Severity, Department */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {CATEGORY_LABELS[analysis.category]}
                  </span>
                  <SeverityBadge severity={analysis.severity} />
                </div>
                <div className="text-xs text-slate-600">
                  Suggested Department:{' '}
                  <span className="font-semibold text-slate-900">{analysis.department}</span>
                </div>
                <p className="text-sm text-slate-700">{analysis.summary_en}</p>

                {/* Confidence bar */}
                <div>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Confidence</span>
                    <span className="font-semibold">{Math.round(analysis.confidence * 100)}%</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${
                        analysis.confidence >= 0.75
                          ? 'bg-emerald-500'
                          : analysis.confidence >= 0.55
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                      }`}
                      style={{ width: `${Math.round(analysis.confidence * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Guard: RETAKE_PHOTO or NOT_CIVIC */}
              {blockedRetakeOrNotCivic && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertOctagon className="h-4 w-4 text-red-600" />
                    Submission Blocked ({analysis.review_status})
                  </div>
                  <p className="mt-1 text-xs">
                    {analysis.retake_reason ||
                      'Photo does not show a valid municipal civic issue or lacks clarity.'}
                  </p>
                  <button
                    type="button"
                    onClick={resetPhoto}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Upload Another Photo
                  </button>
                </div>
              )}

              {/* Guard: MANUAL_REVIEW */}
              {blockedManualReview && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="flex items-center gap-2 font-bold">
                    <ShieldAlert className="h-4 w-4 text-amber-600" />
                    Low Confidence — Auto-Submit Blocked
                  </div>
                  <p className="mt-1 text-xs">
                    Confidence is below 55%. Please upload a clearer, closer photo of the issue.
                  </p>
                  <button
                    type="button"
                    onClick={resetPhoto}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Upload Another Photo
                  </button>
                </div>
              )}

              {/* Guard: OK or CONFIRM */}
              {canProceedSubmit && (
                <div className="space-y-3">
                  {analysisResult.duplicates_preview.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <div className="font-bold">
                        Nearby Similar Reports ({analysisResult.duplicates_preview.length} within
                        100m, 7 days)
                      </div>
                      <ul className="mt-1 space-y-1">
                        {analysisResult.duplicates_preview.map((d) => (
                          <li key={d.ticket_id}>
                            <span className="font-mono font-semibold">{d.ticket_id}</span> &bull;{' '}
                            {d.distance_m}m away &bull; {d.status}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    <span>I confirm this civic issue and location are accurate</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!confirmed || submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Recording Report...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm &amp; Submit Report
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
