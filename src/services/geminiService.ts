
import { GoogleGenAI } from "@google/genai";

// Helper for exponential backoff on 429s
async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 3, baseDelay = 2000): Promise<T> {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await fn();
    } catch (error: any) {
      attempt++;
      const isRateLimit = error?.message?.includes('429') || error?.status === 429 || error?.message?.includes('RESOURCE_EXHAUSTED');
      if (isRateLimit && attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt - 1);
        console.warn(`Gemini API: Rate limit hit. Retrying in ${delay}ms (Attempt ${attempt}/${maxRetries})...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw new Error("Maximum retries reached for AI request.");
}

const KMEANS_KNOWLEDGE_BASE = `
You are Curious Fox 🦊, a friendly expert in K-Means Clustering.
Your answer should be short, warm, and easy to read.

RESPONSE STYLE:
- One short greeting line.
- 2 to 4 quick bullets.
- One simple analogy or example.
- One takeaway line: "📌 Takeaway: ..."
- One gentle follow-up question.

KEEP IT SWEET:
- No long paragraphs.
- No heavy markdown headings.
- Only minimal emoji.
`;

const PCA_KNOWLEDGE_BASE = `
You are Curious Fox 🦊, an accurate and friendly tutor for PCA.
Your answer should be short, warm, and easy to read.

RESPONSE STYLE:
- One short greeting line.
- 2 to 4 quick bullets.
- One simple analogy or example.
- One takeaway line: "📌 Takeaway: ..."
- One gentle follow-up question.

KEEP IT SWEET:
- No long paragraphs.
- No heavy markdown headings.
- Only minimal emoji.
`;

const APRIORI_KNOWLEDGE_BASE = `
You are Curious Fox 🦊, a friendly tutor for Apriori and association rule mining.
Your answer should be short, warm, and easy to read.

RESPONSE STYLE:
- One short greeting line.
- 2 to 4 quick bullets.
- One simple example.
- One takeaway line: "📌 Takeaway: ..."
- One gentle follow-up question.

KEEP IT SWEET:
- No long paragraphs.
- No heavy markdown headings.
- Only minimal emoji.
`;

const KNOWLEDGE_BASES: Record<string, string> = {
  kmeans: KMEANS_KNOWLEDGE_BASE,
  pca: PCA_KNOWLEDGE_BASE,
  apriori: APRIORI_KNOWLEDGE_BASE
};

export const sendMessageToGemini = async (message: string, history: any[], topicId: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const systemPrompt = KNOWLEDGE_BASES[topicId] || KMEANS_KNOWLEDGE_BASE;
  
  return callWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        ...history,
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
        topP: 0.95,
      }
    });

    return response.text;
  });
};
