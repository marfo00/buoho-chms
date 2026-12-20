import { GoogleGenAI } from '@google/genai';
import { applySecurityHeaders, GenericReq, GenericRes, parseJsonBody } from './_lib/authCore.js';

export default async function handler(req: GenericReq, res: GenericRes) {
  applySecurityHeaders(res);
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = parseJsonBody(req.body);
  const text = String(body.text || '').trim();
  if (!text) {
    return res.status(400).json({ error: 'Text is required' });
  }
  if (text.length > 40_000) {
    return res.status(400).json({ error: 'Message is too long (max 40,000 characters).' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(200).json({
      useFallback: true,
      message: 'Gemini API key not configured, using local rule extractor',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are an expert church administrative secretary for Buoho District Church Management System.
Analyze this WhatsApp officer welfare contribution message:
"""
${text}
"""

Extract structured JSON with the following schema:
{
  "eventType": "Retirement" | "Bereavement" | "Wedding" | "Medical Support" | "Emergency Support" | "Appreciation" | "Birthday" | "Funeral" | "Transfer" | "Other",
  "recipient": string,
  "declaredTotal": number | null (MUST be null if not explicitly stated in the text; never guess or compute),
  "paymentInfo": string,
  "contributions": [
    {
      "rawLine": string,
      "contributorName": string,
      "amount": number,
      "isJoint": boolean,
      "notes": string
    }
  ]
}

Keep joint contributions unsplit as a single entry with isJoint=true.
Return ONLY valid JSON matching this schema without markdown fences.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const contentText = response.text || '{}';
    const parsed = JSON.parse(contentText);
    return res.status(200).json({ success: true, data: parsed });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Extraction service error';
    console.error('Error with Gemini API:', message);
    return res.status(200).json({ useFallback: true, error: message });
  }
}
