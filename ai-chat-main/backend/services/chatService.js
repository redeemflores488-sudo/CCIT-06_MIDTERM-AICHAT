const { GoogleGenerativeAI } = require("@google/generative-ai");

const DEFAULT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.0-flash",
];

// Converts a data URL (e.g. "data:image/png;base64,AAAA...") into the
// { mimeType, data } shape the Gemini SDK expects for inline image input.
const parseDataUrl = (dataUrl) => {
  const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
};

const generateResponse = async (userMessage, imageDataUrl) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return `[Mock AI Response]: You said "${userMessage}". (Please set a valid GEMINI_API_KEY in backend/.env)`;
  }

  const candidateModels = [];
  if (process.env.GEMINI_MODEL && process.env.GEMINI_MODEL.trim() !== "") {
    candidateModels.push(process.env.GEMINI_MODEL.trim());
  }
  for (const modelName of DEFAULT_MODELS) {
    if (!candidateModels.includes(modelName)) {
      candidateModels.push(modelName);
    }
  }

  // Build the content parts sent to Gemini: text (if any) + image (if any)
  const parts = [];
  if (userMessage && userMessage.trim() !== "") {
    parts.push({ text: userMessage });
  }
  if (imageDataUrl) {
    const parsed = parseDataUrl(imageDataUrl);
    if (parsed) {
      parts.push({ inlineData: parsed });
      if (parts.length === 1) {
        // Image with no caption: give Gemini an implicit instruction
        parts.unshift({ text: "Describe this image in detail." });
      }
    }
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError = null;

  for (const modelName of candidateModels) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          maxOutputTokens: 500,
        },
      });
      const result = await model.generateContent(parts);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.warn(
        `Gemini model '${modelName}' failed (${error.message}). Trying next available model...`
      );
      lastError = error;
    }
  }

  console.error("All candidate Gemini models failed. Last error:", lastError);
  throw new Error(
    `Failed to generate response from Gemini API: ${lastError ? lastError.message : "Unknown error"}`
  );
};

module.exports = { generateResponse };