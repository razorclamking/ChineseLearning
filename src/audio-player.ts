export interface AudioPlayer {
  play(text: string): Promise<void>;
  replay(): Promise<void>;
  isAvailable(): boolean;
}

export function createAudioPlayer(): AudioPlayer {
  let lastText: string | null = null;

  function isAvailable(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  function speak(text: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (!isAvailable()) {
        reject(new Error("Speech synthesis is not available"));
        return;
      }

      const synth = window.speechSynthesis;

      // Cancel any ongoing speech before starting new one
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";

      utterance.onend = () => resolve();
      utterance.onerror = (event) => {
        // 'canceled' errors happen when we call synth.cancel() — not a real failure
        if (event.error === "canceled") {
          resolve();
          return;
        }
        reject(new Error(`Speech synthesis failed: ${event.error}`));
      };

      synth.speak(utterance);
    });
  }

  async function play(text: string): Promise<void> {
    lastText = text;
    return speak(text);
  }

  async function replay(): Promise<void> {
    if (lastText === null) {
      throw new Error("No text to replay. Call play() first.");
    }
    return speak(lastText);
  }

  return { play, replay, isAvailable };
}
