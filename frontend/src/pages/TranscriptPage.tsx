import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Loader2, Sparkles, FileText } from 'lucide-react';
import api from '../lib/api';
import { ParseResult } from '../types';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { cn } from '../lib/utils';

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

const PROVIDER_LABELS: Record<string, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  groq: 'Groq',
};

function ResultCard({ result }: { result: ParseResult }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            Parse Results
          </CardTitle>
          <CardDescription>
            {result.parsed.projects.length} projects · {result.parsed.alerts.length} alerts extracted
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {result.applied.map((a, i) => (
            <div key={i} className="flex items-center gap-1.5 text-sm">
              <Badge variant={a.action === 'created' ? 'success' : 'info'}>{a.action}</Badge>
              <span className="text-muted-foreground">{a.project}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {result.parsed.projects.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Extracted Projects</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {result.parsed.projects.map((p, i) => (
                <div key={i} className="px-6 py-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{p.name}</span>
                    <Badge variant="info">{p.stage}</Badge>
                    <Badge variant={p.forecastRisk === 'Critical' ? 'danger' : p.forecastRisk === 'At-Risk' ? 'warning' : 'success'}>
                      {p.forecastRisk}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{p.completionPercent}% complete</span>
                  </div>
                  {p.blockers && (
                    <p className="text-xs text-muted-foreground mt-1">Blockers: {p.blockers}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {result.parsed.alerts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Extracted Alerts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {result.parsed.alerts.map((a, i) => (
                <div key={i} className="px-6 py-3 flex items-start gap-3">
                  <Badge variant={a.severity === 'HIGH' ? 'danger' : a.severity === 'MEDIUM' ? 'warning' : 'muted'}>
                    {a.severity}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    <strong className="text-foreground">{a.projectName}</strong> — {a.alertType.replace(/_/g, ' ')}
                    {a.message ? `: ${a.message}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function TranscriptPage() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ParseResult | null>(null);
  const [aiProvider, setAiProvider] = useState('');

  useEffect(() => {
    api.get<{ aiProvider: string }>('/config').then((res) => setAiProvider(res.data.aiProvider)).catch(() => {});
  }, []);

  const providerLabel = PROVIDER_LABELS[aiProvider] ?? 'AI';

  const parse = async (transcriptText: string) => {
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const res = await api.post<ParseResult>('/transcripts/parse', { text: transcriptText });
      setResult(res.data);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Parse failed');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback(async (files: File[]) => {
    if (!files.length) return;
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
        setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Parse failed');
      } finally {
        setLoading(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = (e) => setText(e.target?.result as string);
      reader.readAsText(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/plain': ['.txt'], 'application/pdf': ['.pdf'] },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Parse Meeting Transcript</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {providerLabel ? `${providerLabel} AI` : 'AI'} reads your Monday meeting and updates all projects automatically.
        </p>
      </div>

      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={cn(
          'border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors',
          isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30'
        )}
      >
        <input {...getInputProps()} />
        <Upload className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {isDragActive ? 'Drop file here…' : 'Drag & drop a .txt or .pdf, or click to browse'}
        </p>
        <p className="text-xs text-muted-foreground/60 mt-1">Max 10 MB</p>
      </div>

      {/* Text input */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <CardTitle className="text-base">Paste transcript</CardTitle>
            </div>
            <Button variant="outline" size="sm" onClick={() => setText(DEMO_TRANSCRIPT)}>
              Load demo
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <textarea
            rows={12}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono resize-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 placeholder:text-muted-foreground"
            placeholder="Paste your Monday meeting transcript here…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{text.length} characters</span>
            <Button onClick={() => parse(text)} disabled={loading || !text.trim()}>
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Parsing with {providerLabel}…</>
              ) : (
                <><Sparkles className="w-4 h-4" /> Parse with {providerLabel}</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {result && <ResultCard result={result} />}
    </div>
  );
}
