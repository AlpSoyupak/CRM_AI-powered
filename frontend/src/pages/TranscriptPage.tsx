import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../lib/api';
import { ParseResult } from '../types';

const DEMO_TRANSCRIPT = `Monday Team Meeting – 14 April 2025

Project: Smith Family Extension
- Now 65% complete, entered Construction phase
- Structural engineer sign-off is delayed by 2 weeks – blocker
- Client has paid £45,000 of the £120,000 contract – rest pending
- Risk: At-Risk

Project: Johnson New Build
- Still in DA stage, only 25% complete
- Council approval has been pending 45 days – critical blocker
- Invoice overdue by 30 days – £20,000 still outstanding out of £85,000
- Risk: Critical

Project: Williams Renovation
- Almost done – 92% complete, in Snagging phase
- No blockers, all payments received (£195,000 full contract)
- Risk: On-Track`;

function ResultCard({ result }: { result: ParseResult }) {
  return (
    <div className="space-y-4 mt-6">
      <div className="card p-5">
        <h3 className="font-semibold text-gray-900 mb-3">
          Parse Results — {result.parsed.projects.length} projects, {result.parsed.alerts.length} alerts
        </h3>
        <div className="space-y-2">
          {result.applied.map((a, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span
                className={`badge ${a.action === 'created' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}
              >
                {a.action}
              </span>
              <span className="text-gray-700">{a.project}</span>
            </div>
          ))}
        </div>
      </div>

      {result.parsed.projects.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 font-semibold text-gray-900">
            Extracted Projects
          </div>
          <div className="divide-y divide-gray-100">
            {result.parsed.projects.map((p, i) => (
              <div key={i} className="px-5 py-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-gray-900">{p.name}</span>
                  <span className="badge bg-indigo-100 text-indigo-800">{p.stage}</span>
                  <span
                    className={`badge ${
                      p.forecastRisk === 'Critical'
                        ? 'bg-red-100 text-red-800'
                        : p.forecastRisk === 'At-Risk'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {p.forecastRisk}
                  </span>
                  <span className="text-xs text-gray-500">{p.completionPercent}% complete</span>
                </div>
                {p.blockers && (
                  <div className="text-xs text-gray-500 mt-1">Blockers: {p.blockers}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {result.parsed.alerts.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 font-semibold text-gray-900">
            Extracted Alerts
          </div>
          <div className="divide-y divide-gray-100">
            {result.parsed.alerts.map((a, i) => (
              <div key={i} className="px-5 py-3 flex items-center gap-3">
                <span
                  className={`badge ${
                    a.severity === 'HIGH'
                      ? 'bg-red-100 text-red-800'
                      : a.severity === 'MEDIUM'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {a.severity}
                </span>
                <span className="text-sm text-gray-700">
                  <strong>{a.projectName}</strong> — {a.alertType.replace(/_/g, ' ')}
                  {a.message ? `: ${a.message}` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TranscriptPage() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ParseResult | null>(null);

  const parse = async (transcriptText: string) => {
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const res = await api.post<ParseResult>('/transcripts/parse', { text: transcriptText });
      setResult(res.data);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Parse failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const file = files[0];

      if (file.name.endsWith('.pdf')) {
        setError('');
        setResult(null);
        setLoading(true);
        const form = new FormData();
        form.append('file', file);
        try {
          const res = await api.post<ParseResult>('/transcripts/parse-file', form, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          setResult(res.data);
        } catch (err: unknown) {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Parse failed';
          setError(msg);
        } finally {
          setLoading(false);
        }
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result as string;
          setText(content);
        };
        reader.readAsText(file);
      }
    },
    []
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/plain': ['.txt'], 'application/pdf': ['.pdf'] },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Parse Meeting Transcript</h1>
        <p className="text-sm text-gray-500 mt-1">
          Paste or upload a transcript — Claude AI will extract project updates automatically.
        </p>
      </div>

      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={`card p-8 border-2 border-dashed text-center cursor-pointer transition-colors ${
          isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400'
        }`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-2">
          <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p className="text-sm text-gray-600">
            {isDragActive ? 'Drop the file here…' : 'Drag & drop a .txt or .pdf file, or click to browse'}
          </p>
          <p className="text-xs text-gray-400">Max 10 MB</p>
        </div>
      </div>

      {/* Text area */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <label className="label mb-0" htmlFor="transcript">Or paste transcript text</label>
          <button
            type="button"
            onClick={() => setText(DEMO_TRANSCRIPT)}
            className="btn-secondary text-xs px-3 py-1"
          >
            Load demo transcript
          </button>
        </div>
        <textarea
          id="transcript"
          rows={12}
          className="input resize-y font-mono text-xs"
          placeholder="Paste your Monday meeting transcript here…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="flex items-center justify-between mt-3">
          <span className="text-xs text-gray-400">{text.length} characters</span>
          <button
            onClick={() => parse(text)}
            disabled={loading || !text.trim()}
            className="btn-primary"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Parsing with Claude…
              </>
            ) : (
              'Parse with Claude'
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {result && <ResultCard result={result} />}
    </div>
  );
}
