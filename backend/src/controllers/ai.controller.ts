import { Request, Response, NextFunction } from 'express';
import { AIService } from '../services/ai.service';

export const summarize = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, message: 'messages list is required' });
    }

    const summary = await AIService.summarizeMessages(messages);
    return res.status(200).json({ success: true, summary });
  } catch (error) {
    next(error);
  }
};

export const translate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { text, targetLanguage } = req.body;
    if (!text || !targetLanguage) {
      return res.status(400).json({ success: false, message: 'text and targetLanguage are required' });
    }

    const translatedText = await AIService.translateMessage(text, targetLanguage);
    return res.status(200).json({ success: true, translatedText });
  } catch (error) {
    next(error);
  }
};

export const quickReplies = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, message: 'messages are required' });
    }

    const suggestions = await AIService.suggestReplies(messages);
    return res.status(200).json({ success: true, suggestions });
  } catch (error) {
    next(error);
  }
};

export const rewrite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { text, tone } = req.body;
    if (!text || !tone) {
      return res.status(400).json({ success: false, message: 'text and tone style are required' });
    }

    const rewrittenText = await AIService.adjustTone(text, tone);
    return res.status(200).json({ success: true, rewrittenText });
  } catch (error) {
    next(error);
  }
};

export const moderate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, message: 'text is required' });
    }

    const report = await AIService.autoModerate(text);
    return res.status(200).json({ success: true, report });
  } catch (error) {
    next(error);
  }
};
