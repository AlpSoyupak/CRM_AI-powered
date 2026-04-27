import { config } from '../config';
import { ClaudeParseResult } from '../types';
import { parseTranscript as claudeParseTranscript } from './claude.service';
import { parseTranscript as geminiParseTranscript } from './gemini.service';
import { parseTranscript as groqParseTranscript } from './groq.service';

export async function parseTranscript(transcript: string): Promise<ClaudeParseResult> {
  if (config.aiProvider === 'gemini') {
    return geminiParseTranscript(transcript);
  }
  if (config.aiProvider === 'groq') {
    return groqParseTranscript(transcript);
  }
  return claudeParseTranscript(transcript);
}
