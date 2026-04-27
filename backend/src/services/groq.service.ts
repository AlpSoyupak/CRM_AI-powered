import Groq from 'groq-sdk';
import { config } from '../config';
import { ClaudeParseResult } from '../types';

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
  const client = new Groq({ apiKey: config.groqApiKey });

  const message = await client.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Parse this team meeting transcript and extract all project updates:\n\n${transcript}` },
    ],
    max_tokens: 4096,
  });

  const text = message.choices[0]?.message?.content || '';
  const jsonStr = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

  try {
    return JSON.parse(jsonStr) as ClaudeParseResult;
  } catch {
    throw new Error(`Groq returned invalid JSON: ${text.slice(0, 200)}`);
  }
}
