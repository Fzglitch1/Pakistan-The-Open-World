import { useCallback, useEffect, useRef, useState } from 'react';
import { FacialExpression, Language, RegionId } from './types';

export type VoiceAction =
  | { type: 'move'; forward: number; turn: number; run: boolean }
  | { type: 'stop' }
  | { type: 'jump' }
  | { type: 'interact' }
  | { type: 'drive_toggle' }
  | { type: 'horn' }
  | { type: 'expression'; expression: FacialExpression }
  | { type: 'travel'; region: RegionId };

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function parseVoiceCommand(raw: string): VoiceAction | null {
  const text = raw.toLowerCase().trim();
  if (!text) return null;

  // Stop commands
  if (/\b(stop|halt|ruko|ruk|tham|bus)\b|رکو|بس/.test(text)) {
    return { type: 'stop' };
  }

  // Jump / Climb commands
  if (/\b(jump|climb|hop|up|koodo|kood|charho|charh|upar)\b|چھلانگ|چڑھو|اوپر|کودو/.test(text)) {
    return { type: 'jump' };
  }

  // Interact / Talk / Plant / Help
  if (/\b(talk|interact|help|plant|speak|bat|baat|madad|lagao)\b|بات|مدد|پودا/.test(text)) {
    return { type: 'interact' };
  }

  // Drive / Exit vehicle
  if (/\b(drive|car|jeep|rickshaw|exit|get out|gadi|chalo gadi|utro)\b|گاڑی|رکشہ|اترو/.test(text)) {
    return { type: 'drive_toggle' };
  }

  // Horn
  if (/\b(horn|beep|honk)\b|ہارن/.test(text)) {
    return { type: 'horn' };
  }

  // Facial Expressions
  if (/\b(smile|happy|laugh|muskurao|khush)\b|مسکراؤ|خوش/.test(text)) {
    return { type: 'expression', expression: 'happy' };
  }
  if (/\b(curious|wonder)\b|تجسس/.test(text)) {
    return { type: 'expression', expression: 'curious' };
  }
  if (/\b(surprised|wow)\b|حیرت/.test(text)) {
    return { type: 'expression', expression: 'surprised' };
  }

  // Fast Travel regions
  if (/\b(lahore|punjab|islamabad|minar)\b|لاہور|پنجاب/.test(text)) {
    return { type: 'travel', region: 'islamabad_punjab' };
  }
  if (/\b(swat|karakoram|kpk|mountain|valley)\b|سوات|قراقرم/.test(text)) {
    return { type: 'travel', region: 'kpk_valleys' };
  }
  if (/\b(village|school|indus|gilgit|gaon)\b|گاؤں|اسکول/.test(text)) {
    return { type: 'travel', region: 'gilgit_village' };
  }
  if (/\b(sindh|karachi|sea|beach|ajrak|samandar)\b|سندھ|کراچی|ساحل/.test(text)) {
    return { type: 'travel', region: 'sindh_coast' };
  }
  if (/\b(balochistan|canyon|oasis|hingol)\b|بلوچستان/.test(text)) {
    return { type: 'travel', region: 'balochistan_canyon' };
  }

  // Directional Movement (Walk / Run / Left / Right / Back)
  const run = /\b(run|sprint|fast|bhago|tez|dauro)\b|دوڑو|تیز|بھاگو/.test(text);
  const forward = /\b(walk|forward|go|ahead|move|aage|chalo|chal)\b|آگے|چلو/.test(text)
    ? 1
    : /\b(back|backward|reverse|peeche|piche)\b|پیچھے/.test(text)
      ? -1
      : 0;
  const turn = /\b(left|baen|baye|baein)\b|بائیں/.test(text)
    ? 1
    : /\b(right|daen|daye|daein)\b|دائیں/.test(text)
      ? -1
      : 0;

  if (run || forward !== 0 || turn !== 0) {
    return {
      type: 'move',
      forward: forward !== 0 ? forward : run ? 1 : 0,
      turn,
      run,
    };
  }

  return null;
}

export function useVoiceControl(
  lang: Language,
  onAction: (action: VoiceAction) => void,
) {
  const [supported] = useState(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  });

  const [listening, setListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const listeningRef = useRef(false);
  const onActionRef = useRef(onAction);
  onActionRef.current = onAction;

  const stopListening = useCallback(() => {
    listeningRef.current = false;
    setListening(false);
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    recRef.current = null;
  }, []);

  const startListening = useCallback(() => {
    if (!supported) {
      setErrorMsg(
        lang === 'ur'
          ? 'اس براؤزر میں وائس کنٹرول دستیاب نہیں ہے'
          : 'Voice recognition is not supported in this browser.',
      );
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecCtor) return;

    setErrorMsg(null);
    const rec = new RecCtor();
    rec.continuous = true;
    rec.interimResults = true;
    // en-PK understands both English & Roman/Urdu words well; ur-PK when Urdu selected
    rec.lang = lang === 'ur' ? 'ur-PK' : 'en-US';

    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript?.trim() || '';
        if (!transcript) continue;
        setLastTranscript(transcript);

        const parsed = parseVoiceCommand(transcript);
        if (parsed) {
          onActionRef.current(parsed);
        }
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setErrorMsg(
          lang === 'ur'
            ? 'براہِ کرم مائیکروفون کی اجازت دیں'
            : 'Microphone permission was denied.',
        );
        listeningRef.current = false;
        setListening(false);
      }
    };

    rec.onend = () => {
      if (listeningRef.current) {
        try {
          rec.start();
        } catch {
          listeningRef.current = false;
          setListening(false);
        }
      }
    };

    try {
      rec.start();
      recRef.current = rec;
      listeningRef.current = true;
      setListening(true);
    } catch {
      setErrorMsg(
        lang === 'ur'
          ? 'وائس سروس شروع نہیں ہو سکی'
          : 'Could not start voice recognition.',
      );
    }
  }, [lang, supported]);

  const toggleListening = useCallback(() => {
    if (listeningRef.current) {
      stopListening();
    } else {
      startListening();
    }
  }, [startListening, stopListening]);

  // Restart recognition language cleanly if user toggles EN <-> UR while listening
  useEffect(() => {
    if (listeningRef.current) {
      stopListening();
      const id = window.setTimeout(() => startListening(), 200);
      return () => clearTimeout(id);
    }
  }, [lang, startListening, stopListening]);

  useEffect(() => {
    return () => {
      listeningRef.current = false;
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  return {
    supported,
    listening,
    lastTranscript,
    errorMsg,
    toggleListening,
    stopListening,
  };
}
