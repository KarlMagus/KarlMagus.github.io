export const WORKER_EXTRACT_URL = 'https://karldemoprojects.karlmagus.workers.dev/v1/extract';

export type WorkerProjectId =
  | 'support-copilot'
  | 'nordic-property-ops'
  | 'eu-dealflow-sync'
  | 'clinical-intake-clearance'
  | 'sql-mapping-compiler'
  | 'spark-etl-compiler'
  | 'm365-policy-copilot';

export type ProvenanceMode =
  | 'verified_preset'
  | 'live_gemini'
  | 'edge_cache'
  | 'quota_fallback';

export interface RedactedTokenRecord {
  placeholder: string;
  category: string;
}

export interface RedactionResult {
  redactedText: string;
  tokens: RedactedTokenRecord[];
}

const REDACTION_RULES: Array<[string, RegExp]> = [
  ['EMAIL', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g],
  ['EU_IBAN', /\b(?:FR|IT|DE|LU|NL|ES|BE|GB|DK|SE|NO|FI)\d{2}(?:[\s-]?[A-Z0-9]{4}){2,7}(?:[\s-]?[A-Z0-9]{1,4})?\b/gi],
  ['DK_CPR', /\b(?:0[1-9]|[12]\d|3[01])(?:0[1-9]|1[0-2])\d{2}-\d{4}\b/g],
  ['FR_SIRET_SIREN', /\b(?:SIRET|SIREN)[:\s#-]*\d{3}[\s-]?\d{3}[\s-]?\d{3}(?:[\s-]?\d{5})?\b/gi],
  ['IT_PARTITA_IVA', /\bP\.?\s*IVA[:\s#-]*IT?\d{11}\b|\bIT\d{11}\b/gi],
  ['IT_CODICE_FISCALE', /\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/g],
  ['NL_BSN', /\bBSN[:\s#-]*\d{8,9}\b/gi],
  ['UK_NHS', /\bNHS[:\s#-]*\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/gi],
  ['PHONE', /(?:\+\d{1,3}[\s.-]?)(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}\b/g],
];

export function redactPiiClient(rawText: string): RedactionResult {
  let redactedText = rawText || '';
  const tokens: RedactedTokenRecord[] = [];
  let counter = 1;

  for (const [category, rx] of REDACTION_RULES) {
    redactedText = redactedText.replace(rx, () => {
      const placeholder = `[REDACTED_${category}_${counter}]`;
      counter += 1;
      tokens.push({ placeholder, category });
      return placeholder;
    });
  }

  return { redactedText, tokens };
}

export interface WorkerCallResult<T> {
  ok: boolean;
  provenance: ProvenanceMode;
  latencyMs: number;
  model?: string;
  data?: T;
  error?: string;
}

export async function callPortfolioWorker<T>(
  projectId: WorkerProjectId,
  redactedText: string,
  context: Record<string, string> = {}
): Promise<WorkerCallResult<T>> {
  const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    const resp = await fetch(WORKER_EXTRACT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_id: projectId,
        redacted_text: redactedText.slice(0, 2950),
        context,
      }),
    });
    const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started);
    const json = (await resp.json()) as Record<string, unknown>;

    if (!resp.ok || json.ok === false) {
      return {
        ok: false,
        provenance: 'quota_fallback',
        latencyMs: elapsed,
        error: String(json.error || `HTTP ${resp.status}`),
      };
    }

    const rawProv = String(json.provenance || 'live_gemini');
    const provenance: ProvenanceMode =
      rawProv === 'edge_cache' ? 'edge_cache' : 'live_gemini';

    return {
      ok: true,
      provenance,
      latencyMs: typeof json.latency_ms === 'number' ? json.latency_ms : elapsed,
      model: typeof json.model === 'string' ? json.model : 'gemini-3.5-flash-lite',
      data: (json.data ?? json) as T,
    };
  } catch (err) {
    const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started);
    return {
      ok: false,
      provenance: 'quota_fallback',
      latencyMs: elapsed,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}
