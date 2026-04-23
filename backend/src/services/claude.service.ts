import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import { ClaudeParseResult } from '../types';

const client = new Anthropic({ apiKey: config.anthropicApiKey });

const SYSTEM_PROMPT = `You are a construction project management data parser. Extract project information from a team meeting transcript. Return ONLY valid JSON with this structure:
{
  "projects": [
    {
      "name": "Project Name",
      "stage": "DA",
      "completionPercent": 65,
      "blockers": "Description of blockers or empty string",
      "paymentStatus": "Pending",
      "forecastRisk": "At-Risk"
    }
  ],
  "alerts": [
    {
      "projectName": "Project Name",
      "alertType": "SLOW_PROJECT",
      "severity": "HIGH",
      "message": "Optional description"
    }
  ]
}

Valid stages: CDC, DA, Construction, Snagging, Handover
Valid forecastRisk values: On-Track, At-Risk, Critical
Valid paymentStatus values: Paid, Partially Paid, Pending, Overdue
Valid alertType values: SLOW_PROJECT, UNPAID_INVOICE, MISSING_APPROVAL, MATERIAL_DELAY
Valid severity values: LOW, MEDIUM, HIGH

Return ONLY JSON. No preamble, no explanation, no markdown code blocks.`;

export async function parseTranscript(transcript: string): Promise<ClaudeParseResult> {
  const message = await client.messages.create({
    model: 'claude-opus-4-7',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Parse this team meeting transcript and extract all project updates:\n\n${transcript}`,
      },
    ],
  });

  const text = message.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('');

  const jsonStr = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

  try {
    return JSON.parse(jsonStr) as ClaudeParseResult;
  } catch {
    throw new Error(`Claude returned invalid JSON: ${text.slice(0, 200)}`);
  }
}
