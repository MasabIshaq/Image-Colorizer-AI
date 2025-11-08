import { GoogleGenAI, Modality, Part } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
const model = 'gemini-2.5-flash-image';

// Helper function to pause execution
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function colorizeImage(imagePart: Part): Promise<string> {
  const MAX_RETRIES = 3;
  const RETRY_DELAY_MS = 2000;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: {
          parts: [
            imagePart,
            {
              text: 'You are an expert at photo colorization. Colorize this black and white image. The colors should be vibrant, realistic, and historically accurate if applicable. Do not alter the content of the image, only add color.',
            },
          ],
        },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });

      const parts = response.candidates?.[0]?.content?.parts;
      const finishReason = response.candidates?.[0]?.finishReason;
      
      if (!parts) {
        if (response.promptFeedback?.blockReason) {
          // This is a permanent failure for this prompt, don't retry.
          throw new Error(`Request was blocked: ${response.promptFeedback.blockReason}. Please try a different image.`);
        }
        if (finishReason) {
           if (String(finishReason).includes('RECITATION')) {
            throw new Error("Colorization was blocked for safety reasons, as the result was too similar to existing content. Please try a different image.");
          }
          if (finishReason !== 'STOP') {
           // This is a permanent failure for other reasons, don't retry.
            throw new Error(`Image generation failed. Reason: ${finishReason}.`);
          }
        }
         // This is a permanent failure, don't retry.
        throw new Error("No valid response from the model. Please try again.");
      }

      for (const part of parts) {
        if (part.inlineData?.data) {
          return part.inlineData.data; // Success!
        }
      }

      // This is a permanent failure, don't retry.
      throw new Error("No colorized image data found in API response.");

    } catch (error: any) {
      console.error(`Error on attempt ${attempt}:`, error);

      const errorMessage = error.message || '';
      // Check for a specific, retryable RPC error message.
      const isTransientError = errorMessage.includes("Rpc failed due to xhr error");

      if (isTransientError && attempt < MAX_RETRIES) {
        console.log(`Transient error detected. Retrying in ${RETRY_DELAY_MS / 1000}s...`);
        await sleep(RETRY_DELAY_MS);
        continue; // Move to the next attempt
      }

      // If it's not a transient error, or we've run out of retries, throw a clean error.
      if (error instanceof Error) {
         // Re-throw specific, non-retryable errors to be displayed by the UI.
        if (error.message.startsWith('Request was blocked') || error.message.startsWith('Image generation failed') || error.message.startsWith('Colorization was blocked')) {
            throw error;
        }
      }
      // For all other errors, including the final failed retry, throw a user-friendly message.
      throw new Error("The AI model is currently experiencing issues. Please try again in a moment.");
    }
  }
  // This line should theoretically not be reached, but it's a fallback.
  throw new Error("Failed to colorize image after multiple attempts.");
}