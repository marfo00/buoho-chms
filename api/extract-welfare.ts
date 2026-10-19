import { GoogleGenAI } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: any;
}

interface ApiResponse {
  status: (code: number) => { json: (data: any) => void };
  json: (data: any) => void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text } = req.body || {};
  if (!text) {
    return res.status(400).json({ error: 'Text is required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.json({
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
  "recipient": string (e.g. "Dns. Ernestina Nketiah" or recipient name if mentioned, else ""),
  "declaredTotal": number (the declared total sum mentioned in the text, or null if not explicitly stated),
  "paymentInfo": string (e.g. "MoMo: 0244123456 - Buoho District Welfare Fund"),
  "contributions": [
    {
      "rawLine": string (the exact line from the message),
      "contributorName": string (e.g. "Eld. Kwame Mensah" or "Ps. Thomas & Mrs. Eva Appiah"),
      "amount": number,
      "isJoint": boolean,
      "notes": string
    }
  ]
}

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
    return res.json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Error with Gemini API:', error);
    return res.json({ useFallback: true, error: error.message });
  }
}
