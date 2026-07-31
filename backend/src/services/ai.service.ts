import axios from 'axios';
import { config } from '../config/config';
import logger from '../config/logger';

export class AIService {
  private static getGeminiUrl(): string {
    return `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${config.ai.geminiApiKey}`;
  }

  private static isConfigured(): boolean {
    return !!config.ai.geminiApiKey;
  }

  static async callGemini(prompt: string): Promise<string> {
    if (!this.isConfigured()) {
      logger.warn('Gemini API key is missing. Falling back to local mock AI.');
      return '';
    }

    try {
      const response = await axios.post(
        this.getGeminiUrl(),
        {
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ]
        },
        { headers: { 'Content-Type': 'application/json' } }
      );

      const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error('Empty response from Gemini API');
      }

      return text.trim();
    } catch (error: any) {
      logger.error('Gemini API request failed:', error.response?.data || error.message);
      return '';
    }
  }

  static async summarizeMessages(messages: string[]): Promise<string> {
    if (messages.length === 0) return 'No messages to summarize.';
    const textToSummarize = messages.join('\n');
    const prompt = `Summarize the following chat conversation into a concise bullet-point summary, extracting key details and decisions:\n\n${textToSummarize}`;

    const result = await this.callGemini(prompt);
    return result || 'Mock Summary: The users discussed initializing the project repository and planning database setups. Key steps include starting Node server and React client.';
  }

  static async translateMessage(text: string, targetLanguage: string): Promise<string> {
    if (!text) return '';
    const prompt = `Translate the following message into ${targetLanguage}. Return ONLY the translated text, without quotes, explanations or formatting:\n\n${text}`;

    const result = await this.callGemini(prompt);
    return result || `[Mock Translation to ${targetLanguage}]: ${text}`;
  }

  static async suggestReplies(messages: string[]): Promise<string[]> {
    if (messages.length === 0) return ['Hello!', 'How can I help?', 'Sure!'];
    const recentChat = messages.slice(-5).join('\n');
    const prompt = `Based on the following chat logs, suggest exactly 3 short, conversational, and context-aware quick replies that the recipient could send next. Return them as a JSON list of strings, for example ["Yes, sure!", "Thanks!", "Let me check."]:\n\n${recentChat}`;

    const result = await this.callGemini(prompt);
    if (result) {
      try {
        const cleaned = result.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed)) return parsed.slice(0, 3);
      } catch (err) {
        logger.warn('Failed to parse Gemini quick replies JSON, using fallback.');
      }
    }

    return ['Sounds good!', 'Understood, thanks!', 'I will take a look at it soon.'];
  }

  static async adjustTone(text: string, tone: string): Promise<string> {
    if (!text) return '';
    const prompt = `Rewrite the following message to sound ${tone}. Maintain the original meaning but change the delivery style. Return ONLY the rewritten text, without quotes or remarks:\n\n${text}`;

    const result = await this.callGemini(prompt);
    return result || `[Mock Rewrite (${tone})]: ${text}`;
  }

  static async autoModerate(text: string): Promise<{ isToxic: boolean; reason?: string }> {
    if (!text) return { isToxic: false };
    const prompt = `Analyze the following message for hate speech, severe toxicity, spam, or scams. Return exactly in JSON format: {"isToxic": true/false, "reason": "reason description or null"}:\n\n${text}`;

    const result = await this.callGemini(prompt);
    if (result) {
      try {
        const cleaned = result.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleaned);
      } catch (err) {
        logger.warn('Failed to parse moderation JSON.');
      }
    }

    // Default mock check: basic spam/curse word filter
    const lower = text.toLowerCase();
    const spamWords = ['buy cheap pills', 'make money fast online', 'free bitcoin'];
    const isToxic = spamWords.some(w => lower.includes(w));
    return {
      isToxic,
      reason: isToxic ? 'Flagged as potential spam or commercial advertisement' : undefined
    };
  }
}
