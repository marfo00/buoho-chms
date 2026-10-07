import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '10mb' }));

// Welfare extraction API endpoint
app.post('/api/extract-welfare', async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ error: 'Text is required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.json({ useFallback: true, message: 'Gemini API key not configured, using local rule extractor' });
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
});

// Start server with Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Buoho District CHMS Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
