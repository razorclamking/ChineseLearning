import React, { useState, useRef, useCallback } from 'react';
import type { AppPhase, ReviewEntry, SessionProgress } from './types';
import { parseReviewList } from './parser';
import { createAudioPlayer } from './audio-player';
import { recognizeCharacters, setApiKey } from './character-recognizer';
import { validateText } from './validator';
import { DrawingCanvasComponent } from './components/DrawingCanvas';
import './styles.css';

// Expose setApiKey globally for console configuration
(window as unknown as Record<string, unknown>).setApiKey = setApiKey;

const audioPlayer = createAudioPlayer();

export function App() {
  const [phase, setPhase] = useState<AppPhase>('loading');
  const [view, setView] = useState<'setup' | 'review' | 'summary'>('setup');

  // Setup state
  const [inputText, setInputText] = useState('');
  const [parseError, setParseError] = useState('');

  // Session state
  const [entries, setEntries] = useState<ReviewEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<Array<{ entry: ReviewEntry; isCorrect: boolean }>>([]);

  // Review state
  const [pinyin, setPinyin] = useState('');
  const [resultMessage, setResultMessage] = useState('');
  const [resultType, setResultType] = useState<'correct' | 'incorrect' | ''>('');

  const canvasRef = useRef<{ clear: () => void; toDataURL: () => string; disable: () => void } | null>(null);

  const getProgress = useCallback((): SessionProgress => {
    const correct = results.filter(r => r.isCorrect).length;
    const incorrect = results.filter(r => !r.isCorrect).length;
    return {
      total: results.length,
      correct,
      incorrect,
      incorrectEntries: results.filter(r => !r.isCorrect).map(r => r.entry),
    };
  }, [results]);

  const presentEntry = useCallback(async (entryList: ReviewEntry[], index: number) => {
    const entry = entryList[index];
    setResultMessage('');
    setResultType('');
    setPinyin('');
    setPhase('listening');

    if (audioPlayer.isAvailable()) {
      try {
        await audioPlayer.play(entry.text);
      } catch {
        setPinyin(entry.pinyin);
      }
    } else {
      setPinyin(entry.pinyin);
    }
    setPhase('drawing');
  }, []);

  const handleStart = useCallback(() => {
    const input = inputText.trim();
    setParseError('');
    if (!input) {
      setParseError('Please paste a review list.');
      return;
    }
    const result = parseReviewList(input);
    if (!result.success) {
      setParseError(result.error);
      return;
    }
    setEntries(result.entries);
    setCurrentIndex(0);
    setResults([]);
    setView('review');
    presentEntry(result.entries, 0);
  }, [inputText, presentEntry]);

  const handleSubmit = useCallback(async () => {
    if (phase !== 'drawing' || !canvasRef.current) return;

    setPhase('recognizing');
    canvasRef.current.disable();

    const imageData = canvasRef.current.toDataURL();
    const recognitionResult = await recognizeCharacters(imageData);

    if (!recognitionResult.success) {
      setResultMessage(`Could not recognize characters: ${recognitionResult.error}. Please try again.`);
      setResultType('incorrect');
      setPhase('drawing');
      return;
    }

    const entry = entries[currentIndex];
    const validation = validateText(recognitionResult.text, entry.text);

    setPhase('result');
    if (validation.isCorrect) {
      setResultMessage('✅ Correct!');
      setResultType('correct');
    } else {
      setResultMessage(`❌ Incorrect — expected: ${validation.expected}`);
      setResultType('incorrect');
    }

    const newResults = [...results, { entry, isCorrect: validation.isCorrect }];
    setResults(newResults);
    const nextIndex = currentIndex + 1;

    setTimeout(() => {
      if (nextIndex >= entries.length) {
        setView('summary');
        setPhase('summary');
      } else {
        setCurrentIndex(nextIndex);
        presentEntry(entries, nextIndex);
      }
    }, 1500);
  }, [phase, entries, currentIndex, results, presentEntry]);

  const handleReplay = useCallback(async () => {
    if (phase === 'recognizing') return;
    try {
      await audioPlayer.replay();
    } catch {
      setPinyin(entries[currentIndex]?.pinyin ?? '');
    }
  }, [phase, entries, currentIndex]);

  const handleClear = useCallback(() => {
    if (phase === 'drawing') canvasRef.current?.clear();
  }, [phase]);

  const handleRestart = useCallback(() => {
    setCurrentIndex(0);
    setResults([]);
    setView('review');
    presentEntry(entries, 0);
  }, [entries, presentEntry]);

  const progress = getProgress();

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>✏️ 汉字复习</h1>
      </header>

      {view === 'setup' && (
        <div className="card">
          <label htmlFor="review-list-input">Paste your review list (JSON):</label>
          <textarea
            id="review-list-input"
            className="input-textarea"
            placeholder='[{ "text": "你", "pinyin": "nǐ" }]'
            value={inputText}
            onChange={e => setInputText(e.target.value)}
          />
          {parseError && <div className="error-text" role="alert">{parseError}</div>}
          <button className="btn btn-primary full-width" onClick={handleStart}>Start ▶</button>
        </div>
      )}

      {view === 'review' && (
        <div className="card">
          <div className="progress-bar">
            Entry {currentIndex + 1} of {entries.length}
          </div>
          {pinyin && <div className="pinyin-display" aria-live="polite">{pinyin}</div>}
          <DrawingCanvasComponent
            ref={canvasRef}
            characterCount={entries[currentIndex]?.text.length ?? 1}
            enabled={phase === 'drawing'}
          />
          <div className="controls">
            <button className="btn btn-secondary" onClick={handleReplay} disabled={phase === 'recognizing'}>🔊 Replay</button>
            <button className="btn btn-secondary" onClick={handleClear} disabled={phase !== 'drawing'}>🧹 Clear</button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={phase !== 'drawing'}>✅ Submit</button>
          </div>
          {resultMessage && (
            <div className={`result-display ${resultType}`} role="alert">{resultMessage}</div>
          )}
        </div>
      )}

      {view === 'summary' && (
        <div className="card">
          <h2 className="summary-title">🎉 Session Complete!</h2>
          <div className="summary-stats">
            <div className="stat-card stat-total">
              <span className="stat-number">{progress.total}</span>
              <span className="stat-label">Total</span>
            </div>
            <div className="stat-card stat-correct">
              <span className="stat-number">{progress.correct}</span>
              <span className="stat-label">Correct</span>
            </div>
            <div className="stat-card stat-incorrect">
              <span className="stat-number">{progress.incorrect}</span>
              <span className="stat-label">Incorrect</span>
            </div>
          </div>
          {progress.incorrectEntries.length > 0 && (
            <div className="incorrect-list">
              <h3>Needs more practice:</h3>
              {progress.incorrectEntries.map((entry, i) => (
                <div key={i} className="incorrect-entry">
                  <span className="entry-text">{entry.text}</span>
                  <span className="entry-pinyin">{entry.pinyin}</span>
                </div>
              ))}
            </div>
          )}
          <button className="btn btn-primary full-width" onClick={handleRestart}>🔄 Restart</button>
        </div>
      )}
    </div>
  );
}
