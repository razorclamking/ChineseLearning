import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { recognizeCharacters, setApiKey } from './character-recognizer';

describe('recognizeCharacters', () => {
  const validDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';

  beforeEach(() => {
    setApiKey('test-api-key');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setApiKey('');
  });

  it('returns failure when API key is not configured', async () => {
    setApiKey('');
    const result = await recognizeCharacters(validDataUrl);
    expect(result).toEqual({ success: false, error: 'API key is not configured' });
  });

  it('returns failure for invalid image data format', async () => {
    const result = await recognizeCharacters('not-a-data-url');
    expect(result).toEqual({ success: false, error: 'Invalid image data format' });
  });

  it('returns recognized text on successful API response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        responses: [{
          fullTextAnnotation: { text: '你好' },
        }],
      }),
    }));

    const result = await recognizeCharacters(validDataUrl);
    expect(result).toEqual({ success: true, text: '你好' });
  });

  it('returns failure on network error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const result = await recognizeCharacters(validDataUrl);
    expect(result).toEqual({
      success: false,
      error: 'Network error: unable to reach recognition service',
    });
  });

  it('returns failure on non-ok HTTP response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
    }));

    const result = await recognizeCharacters(validDataUrl);
    expect(result).toEqual({
      success: false,
      error: 'Recognition service error: 403',
    });
  });

  it('returns failure when response JSON is invalid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.reject(new Error('bad json')),
    }));

    const result = await recognizeCharacters(validDataUrl);
    expect(result).toEqual({
      success: false,
      error: 'Invalid response from recognition service',
    });
  });

  it('returns failure when no text is detected (empty responses)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ responses: [{}] }),
    }));

    const result = await recognizeCharacters(validDataUrl);
    expect(result).toEqual({
      success: false,
      error: 'No text detected in the drawn image',
    });
  });

  it('returns failure when fullTextAnnotation text is empty', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        responses: [{
          fullTextAnnotation: { text: '   ' },
        }],
      }),
    }));

    const result = await recognizeCharacters(validDataUrl);
    expect(result).toEqual({
      success: false,
      error: 'No text detected in the drawn image',
    });
  });

  it('trims whitespace from recognized text', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        responses: [{
          fullTextAnnotation: { text: '  你好吗  \n' },
        }],
      }),
    }));

    const result = await recognizeCharacters(validDataUrl);
    expect(result).toEqual({ success: true, text: '你好吗' });
  });

  it('sends correct request body to the API', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        responses: [{ fullTextAnnotation: { text: '你' } }],
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await recognizeCharacters(validDataUrl);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('key=test-api-key'),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{
            image: { content: 'iVBORw0KGgoAAAANSUhEUg==' },
            features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
          }],
        }),
      }),
    );
  });
});
