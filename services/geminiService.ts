import { GoogleGenAI } from "@google/genai";

// Initialize the Gemini client
// Note: We use the 2.5 Flash model for speed.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getComicCommentary = async (hasWon: boolean, streak: number): Promise<string> => {
  try {
    const model = 'gemini-2.5-flash';
    const prompt = `
      You are a hyper-energetic comic book narrator.
      The player just ${hasWon ? 'WON' : 'LOST'} a coin flip.
      Current streak: ${streak}.
      Generate a very short, punchy, dramatic exclamation (max 10 words).
      Use onomatopoeia if appropriate (POW! BAM! ZAP!).
      Do not include quotes around the text.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });

    return response.text?.trim() || (hasWon ? "BOOM! VICTORY!" : "SPLAT! DEFEAT!");
  } catch (error) {
    console.error("Gemini commentary failed", error);
    // Fallback messages if API key is missing or error occurs
    return hasWon ? "SPECTACULAR WIN!" : "BETTER LUCK NEXT TIME!";
  }
};
