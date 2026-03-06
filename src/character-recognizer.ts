import type { RecognitionResult, RecognitionFailure } from './types';

const VISION_API_URL = 'https://vision.googleapis.com/v1/images:annotate';

let apiKey = '';

export function setApiKey(key: string): void {
  apiKey = key;
}

export function getApiKey(): string {
  return apiKey;
}

/**
 * Recognizes Chinese characters from a canvas image using Google Cloud Vision API.
 * @param imageData - A data URL string from canvas.toDataURL()
 * @returns RecognitionResult on success, RecognitionFailure on error or no match
 */
export async function recognizeCharacters(
  imageData: string
): Promise<RecognitionResult | RecognitionFailure> {
  if (!apiKey) {
    return { success: false, error: 'API key is not configured' };
  }

  // Strip the data URL prefix to get raw base64
  const base64Match = imageData.match(/^data:.+;base64,(.+)$/);
  if (!base64Match) {
    return { success: false, error: 'Invalid image data format' };
  }
  const base64Image = base64Match[1];

  const requestBody = {
    requests: [
      {
        image: { content: base64Image },
        features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
      },
    ],
  };

  let response: Response;
  try {
    response = await fetch(`${VISION_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });
  } catch {
    return { success: false, error: 'Network error: unable to reach recognition service' };
  }

  if (!response.ok) {
    return { success: false, error: `Recognition service error: ${response.status}` };
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    return { success: false, error: 'Invalid response from recognition service' };
  }

  const text = extractText(data);
  if (!text) {
    return { success: false, error: 'No text detected in the drawn image' };
  }

  return { success: true, text };
}

function extractText(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;

  const body = data as Record<string, unknown>;
  const responses = body.responses;
  if (!Array.isArray(responses) || responses.length === 0) return null;

  const firstResponse = responses[0] as Record<string, unknown> | undefined;
  if (!firstResponse) return null;

  const fullAnnotation = firstResponse.fullTextAnnotation as Record<string, unknown> | undefined;
  if (!fullAnnotation || typeof fullAnnotation.text !== 'string') return null;

  const text = fullAnnotation.text.trim();
  return text.length > 0 ? text : null;
}
