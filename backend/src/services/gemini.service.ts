import { GoogleGenerativeAI } from '@google/generative-ai';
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
  const genAI = new GoogleGenerativeAI(config.geminiApiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash-lite',
    systemInstruction: SYSTEM_PROMPT,
  });

  const result = await model.generateContent(
    `Parse this team meeting transcript and extract all project updates:\n\n${transcript}`
  );

  const text = result.response.text();
  const jsonStr = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');

  try {
    return JSON.parse(jsonStr) as ClaudeParseResult;
  } catch {
    throw new Error(`Gemini returned invalid JSON: ${text.slice(0, 200)}`);
  }
}
