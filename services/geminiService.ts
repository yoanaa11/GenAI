
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { ExtractionResponse } from "../types";

const fileToPart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = (reader.result as string).split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const extractTransactionsFromFile = async (file: File): Promise<ExtractionResponse> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-3-flash-preview';

  const filePart = await fileToPart(file);

  const prompt = `
    Analyze the uploaded bank statement file.
    Extract ALL transactions and return structured JSON output.

    REQUIREMENTS:
    1. Handle: OCR noise, multi-page layout, and different bank formats.
    2. Ignore: Headers, footers, page numbers, balance summaries, totals, and non-transaction rows.
    3. Formatting Rules:
       - Date: strictly YYYY-MM-DD.
       - Amount: positive for deposits/income, negative for expenses/withdrawals.
       - Category: auto-detect (groceries, dining, transport, salary, bills, entertainment, health, shopping, other).
       - Skip no transactions. If unclear, use 'other'.

    Return a strictly valid JSON object with 'transactions', 'summary', and 'spending_by_category'.
  `;

  const response: GenerateContentResponse = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        filePart,
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          transactions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                date: { type: Type.STRING },
                description: { type: Type.STRING },
                amount: { type: Type.NUMBER },
                category: { type: Type.STRING },
                notes: { type: Type.STRING }
              },
              required: ["date", "description", "amount", "category"]
            }
          },
          summary: {
            type: Type.OBJECT,
            properties: {
              total_transactions: { type: Type.NUMBER },
              total_income: { type: Type.NUMBER },
              total_expenses: { type: Type.NUMBER },
              net_balance: { type: Type.NUMBER }
            }
          },
          spending_by_category: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                total_spent: { type: Type.NUMBER },
                percentage: { type: Type.NUMBER }
              }
            }
          }
        },
        required: ["transactions", "summary", "spending_by_category"]
      }
    }
  });

  try {
    const resultText = response.text || "{}";
    return JSON.parse(resultText);
  } catch (err) {
    console.error(`Failed to parse response for ${file.name}:`, err);
    throw new Error(`Failed to process ${file.name}. Please ensure the document is clear.`);
  }
};
