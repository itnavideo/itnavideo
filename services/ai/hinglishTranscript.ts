export type HinglishTimedWord = {
  word: string;
  start: number;
  end: number;
};

export type HinglishTranscriptSegment = {
  id?: string | number;
  start: number;
  end: number;
  text: string;
};

const DEVANAGARI_RANGE = /[\u0900-\u097F]/;
const URDU_ARABIC_RANGE = /[\u0600-\u06FF]/;
const DEVANAGARI_TOKEN = /[\u0900-\u097F]+/g;
const URDU_ARABIC_TOKEN = /[\u0600-\u06FF]+/g;
const ROMAN_HINGLISH_HINT = /\b(kya|hai|hain|nahi|nahin|naheen|kaise|kaisa|kyun|karna|karo|karte|karoge|kehte|paise|paisa|bhai|aap|apko|tum|ye|yeh|woh|jo|bhi|aur|lekin|chahiye|zaroori|samjho|dekho|form bhar|apply kar|download kar)\b/i;

const DEVANAGARI_WORDS: Record<string, string> = {
  'लोग': 'log',
  'कहते': 'kehte',
  'कहता': 'kehta',
  'कहती': 'kehti',
  'हैं': 'hain',
  'है': 'hai',
  'सही': 'sahi',
  'बात': 'baat',
  'पर': 'par',
  'भाई': 'bhai',
  'बिना': 'bina',
  'पैसे': 'paise',
  'पैसा': 'paisa',
  'के': 'ke',
  'की': 'ki',
  'का': 'ka',
  'खुशी': 'khushi',
  'ढूंढना': 'dhoondhna',
  'धूंधना': 'dhoondhna',
  'दूंधना': 'dhoondhna',
  'और': 'aur',
  'भी': 'bhi',
  'मुश्किल': 'mushkil',
  'सुबह': 'subah',
  'सुबा': 'subah',
  'उठने': 'uthne',
  'उतने': 'uthne',
  'से': 'se',
  'लेके': 'leke',
  'लिए': 'liye',
  'लिये': 'liye',
};

const URDU_WORDS: Record<string, string> = {
  'لوگ': 'log',
  'کہتے': 'kehte',
  'کہتا': 'kehta',
  'کہتی': 'kehti',
  'ہیں': 'hain',
  'ہے': 'hai',
  'صحیح': 'sahi',
  'بات': 'baat',
  'پر': 'par',
  'بھائی': 'bhai',
  'بغیر': 'baghair',
  'پیسے': 'paise',
  'پیسہ': 'paisa',
  'کے': 'ke',
  'کی': 'ki',
  'کا': 'ka',
  'خوشی': 'khushi',
  'ڈھونڈنا': 'dhoondhna',
  'اور': 'aur',
  'بھی': 'bhi',
  'مشکل': 'mushkil',
  'صبح': 'subah',
  'اٹھنے': 'uthne',
  'سے': 'se',
  'لیے': 'liye',
};

const DEVANAGARI_CONSONANTS: Record<string, string> = {
  क: 'k',
  ख: 'kh',
  ग: 'g',
  घ: 'gh',
  ङ: 'ng',
  च: 'ch',
  छ: 'chh',
  ज: 'j',
  झ: 'jh',
  ञ: 'ny',
  ट: 't',
  ठ: 'th',
  ड: 'd',
  ढ: 'dh',
  ण: 'n',
  त: 't',
  थ: 'th',
  द: 'd',
  ध: 'dh',
  न: 'n',
  प: 'p',
  फ: 'ph',
  ब: 'b',
  भ: 'bh',
  म: 'm',
  य: 'y',
  र: 'r',
  ल: 'l',
  व: 'v',
  श: 'sh',
  ष: 'sh',
  स: 's',
  ह: 'h',
  क्ष: 'ksh',
  त्र: 'tr',
  ज्ञ: 'gy',
};

const DEVANAGARI_VOWELS: Record<string, string> = {
  अ: 'a',
  आ: 'aa',
  इ: 'i',
  ई: 'ee',
  उ: 'u',
  ऊ: 'oo',
  ऋ: 'ri',
  ए: 'e',
  ऐ: 'ai',
  ओ: 'o',
  औ: 'au',
};

const DEVANAGARI_MATRAS: Record<string, string> = {
  'ा': 'aa',
  'ि': 'i',
  'ी': 'ee',
  'ु': 'u',
  'ू': 'oo',
  'ृ': 'ri',
  'े': 'e',
  'ै': 'ai',
  'ो': 'o',
  'ौ': 'au',
  'ं': 'n',
  'ँ': 'n',
  'ः': 'h',
};

const URDU_CHARS: Record<string, string> = {
  ا: 'a',
  آ: 'aa',
  ب: 'b',
  پ: 'p',
  ت: 't',
  ٹ: 't',
  ث: 's',
  ج: 'j',
  چ: 'ch',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ڈ: 'd',
  ذ: 'z',
  ر: 'r',
  ڑ: 'r',
  ز: 'z',
  ژ: 'zh',
  س: 's',
  ش: 'sh',
  ص: 's',
  ض: 'z',
  ط: 't',
  ظ: 'z',
  ع: 'a',
  غ: 'gh',
  ف: 'f',
  ق: 'q',
  ک: 'k',
  گ: 'g',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ں: 'n',
  و: 'o',
  ہ: 'h',
  ھ: 'h',
  ء: '',
  ی: 'i',
  ے: 'e',
};

export function hasHindiUrduScript(value: string) {
  return DEVANAGARI_RANGE.test(value) || URDU_ARABIC_RANGE.test(value);
}

export function hasRomanHinglish(value: string) {
  return ROMAN_HINGLISH_HINT.test(value);
}

export function cleanHinglishTranscriptText(value: string) {
  const source = String(value || '').trim();
  if (!source) return '';

  const romanized = source
    .replace(DEVANAGARI_TOKEN, (token) => transliterateDevanagariToken(token))
    .replace(URDU_ARABIC_TOKEN, (token) => transliterateUrduToken(token));

  return cleanRomanSpacing(applyHinglishPhraseFixes(romanized));
}

export function normalizeTranscriptForPlanner({
  transcript,
  words,
  segments,
}: {
  transcript: string;
  words?: HinglishTimedWord[];
  segments?: HinglishTranscriptSegment[];
}) {
  const combined = [
    transcript,
    ...(words || []).map((word) => word.word),
    ...(segments || []).map((segment) => segment.text),
  ].join(' ');
  const sourceHadHindiUrduScript = hasHindiUrduScript(combined);
  const cleanedTranscript = cleanHinglishTranscriptText(transcript);
  const cleanedWords = words
    ?.map((word) => ({
      ...word,
      word: cleanHinglishTranscriptText(word.word),
    }))
    .filter((word) => word.word);
  const cleanedSegments = segments
    ?.map((segment) => ({
      ...segment,
      text: cleanHinglishTranscriptText(segment.text),
    }))
    .filter((segment) => segment.text);
  const cleanedCombined = [
    cleanedTranscript,
    ...(cleanedWords || []).map((word) => word.word),
    ...(cleanedSegments || []).map((segment) => segment.text),
  ].join(' ');
  const sourceHadRomanHinglish = hasRomanHinglish(cleanedCombined);

  return {
    transcript: cleanedTranscript,
    words: cleanedWords,
    segments: cleanedSegments,
    languageHint: sourceHadHindiUrduScript || sourceHadRomanHinglish ? ('hinglish' as const) : undefined,
    sourceHadHindiUrduScript,
    sourceHadRomanHinglish,
  };
}

function transliterateDevanagariToken(token: string) {
  const direct = DEVANAGARI_WORDS[token];
  if (direct) return direct;

  const chars = Array.from(token.normalize('NFC'));
  let output = '';

  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index];
    const next = chars[index + 1];

    if (DEVANAGARI_VOWELS[char]) {
      output += DEVANAGARI_VOWELS[char];
      continue;
    }

    if (DEVANAGARI_CONSONANTS[char]) {
      output += DEVANAGARI_CONSONANTS[char];
      if (next === '्') {
        index += 1;
      } else if (next && DEVANAGARI_MATRAS[next]) {
        output += DEVANAGARI_MATRAS[next];
        index += 1;
      } else {
        output += 'a';
      }
      continue;
    }

    if (DEVANAGARI_MATRAS[char]) {
      output += DEVANAGARI_MATRAS[char];
    }
  }

  return postProcessHinglishToken(output);
}

function transliterateUrduToken(token: string) {
  const direct = URDU_WORDS[token];
  if (direct) return direct;
  return postProcessHinglishToken(Array.from(token).map((char) => URDU_CHARS[char] ?? '').join(''));
}

function postProcessHinglishToken(value: string) {
  let token = value.toLowerCase();
  token = applyHinglishPhraseFixes(token);
  if (token.length > 3 && /[bcdfghjklmnpqrstvwxyz]a$/.test(token)) {
    token = token.slice(0, -1);
  }
  return token;
}

function applyHinglishPhraseFixes(value: string) {
  return value
    .replace(/\b(?:paan|pan|pain)\s+(?:card|kaard|kard)\b/gi, 'PAN Card')
    .replace(/\bpancard\b/gi, 'PAN Card')
    .replace(/\bpaincard\b/gi, 'PAN Card')
    .replace(/\baadhaar\b/gi, 'Aadhaar')
    .replace(/\baadhar\b/gi, 'Aadhaar')
    .replace(/\badhar\b/gi, 'Aadhaar')
    .replace(/\b(?:apalaaee|aply|applye|apliye|applai)\b/gi, 'Apply')
    .replace(/\bapply\s+kar(?:na|ne|o|te)?\b/gi, 'Apply karna')
    .replace(/\bform\s+bar(?:na|ne)?\b/gi, 'form bharna')
    .replace(/\b(?:dokumaints|documents?|dakuments|documants)\b/gi, 'Documents')
    .replace(/\b(?:egjam|exjam|exam)\s+date\b/gi, 'Exam Date')
    .replace(/\bnaheen\b/gi, 'nahi')
    .replace(/\bnahin\b/gi, 'nahi')
    .replace(/\bkahete\b/gi, 'kehte')
    .replace(/\bkahate\b/gi, 'kehte')
    .replace(/\bkahte\b/gi, 'kehte')
    .replace(/\bbaata\b/gi, 'baat')
    .replace(/\bkhushee\b/gi, 'khushi')
    .replace(/\bdhoondhanaa\b/gi, 'dhoondhna')
    .replace(/\bdhoondhana\b/gi, 'dhoondhna')
    .replace(/\bdhoondhnaa\b/gi, 'dhoondhna')
    .replace(/\bmushkila\b/gi, 'mushkil')
    .replace(/\butane\b/gi, 'uthne')
    .replace(/\butna\b/gi, 'uthna')
    .replace(/\bsuba\b/gi, 'subah')
    .replace(/\bliye liye\b/gi, 'liye')
    .replace(/\bke khushi\b/gi, 'ke khushi');
}

function cleanRomanSpacing(value: string) {
  return value
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/([([{])\s+/g, '$1')
    .replace(/\s+([)\]}])/g, '$1')
    .trim();
}

const WHISPER_PROMPT_ECHO_RE =
  /(?:transcribe (?:speech|spoken audio) (?:with high precision|in clean english)[^.?!]*[.?!]?|filter out background ambient noise[^.?!]*[.?!]?|if speech is in hindi or hinglish[^.?!]*[.?!]?|do not use devanagari[^.?!]*[.?!]?|if speech with high precision)/gi;

function stripHallucinationsAndStutters(text: string): string {
  return cleanRomanSpacing(
    String(text || '')
      .replace(WHISPER_PROMPT_ECHO_RE, ' ')
      // Collapse 3+ consecutive identical words (e.g., "kar kar kar kar" -> "kar")
      .replace(/\b(\w+)(?:\s+\1){2,}\b/gi, '$1')
  );
}

/**
 * Dual-Language Processing Architecture:
 * - original_transcript: Preserved original speech transcript
 * - romanized_transcript: Clean Roman transliteration for captions (never translated to English)
 * - english_semantic_transcript: Internal English semantic translation for asset discovery & AI scene planning (never shown as captions)
 */
export async function cleanAndRomanizeTranscriptWithAI(params: {
  transcript: string;
  segments: HinglishTranscriptSegment[];
  words: HinglishTimedWord[];
}): Promise<{
  original_transcript: string;
  romanized_transcript: string;
  english_semantic_transcript: string;
  transcript: string;
  segments: HinglishTranscriptSegment[];
  englishSemanticSegments: string[];
  words: HinglishTimedWord[];
}> {
  const originalSegments = (params.segments || [])
    .map((s) => ({ ...s, text: stripHallucinationsAndStutters(s.text) }))
    .filter((s) => s.text.length > 0);
  const originalTranscript = stripHallucinationsAndStutters(
    params.transcript || originalSegments.map((s) => s.text).join(' ')
  );

  const hasNonLatinScript = /[\u0900-\u0DFF\u0600-\u06FF]/.test(originalTranscript);
  const looksHindiOrRegional =
    hasNonLatinScript ||
    ROMAN_HINGLISH_HINT.test(originalTranscript) ||
    /\b(ghanitae|gandte|mahtap|semenloonga|soneke|kaki|paghaar|bharat|humein|padhai|mehnat|vanwas|rajpaat|aapka|karna|chahte|samay)\b/i.test(
      originalTranscript
    );

  if (!looksHindiOrRegional || originalSegments.length === 0) {
    const cleanWords = (params.words || []).filter((w) => !WHISPER_PROMPT_ECHO_RE.test(w.word));
    return {
      original_transcript: originalTranscript,
      romanized_transcript: originalTranscript,
      english_semantic_transcript: originalTranscript,
      transcript: originalTranscript,
      segments: originalSegments,
      englishSemanticSegments: originalSegments.map((s) => s.text),
      words: cleanWords,
    };
  }

  try {
    const { fetchGroqWithFailover, getGroqApiKeys } = await import('./groqKeyPool');
    if (getGroqApiKeys().length === 0) {
      return {
        original_transcript: originalTranscript,
        romanized_transcript: originalTranscript,
        english_semantic_transcript: originalTranscript,
        transcript: originalTranscript,
        segments: originalSegments,
        englishSemanticSegments: originalSegments.map((s) => s.text),
        words: params.words,
      };
    }

    const res = await fetchGroqWithFailover(
      'https://api.groq.com/openai/v1/chat/completions',
      (key) => ({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-oss-120b',
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You perform Dual-Language Processing for Hindi & Indian regional language video scripts. ' +
                'For each input segment, produce TWO separate outputs:\n' +
                '1. "roman": Clean, natural Roman transliteration in Latin letters (NEVER translate to English! e.g., "भारत एक विकासशील देश है।" -> "Bharat ek vikasheel desh hai."). Fix broken ASR phonetic spellings ("ghanitae"/"gandte" -> "ghante", "mahtap takk" -> "mein tab tak") and remove stutters.\n' +
                '2. "english": Concise, accurate internal English semantic translation for visual asset search and scene understanding ONLY. Preserve proper nouns, names, cultural terms, places, and technical terms accurately (e.g. "Shri Ram", "Vanwas", "Ayodhya", "DoorDash Drive", "PAN Card") without blindly translating them.\n' +
                'Return strict JSON: { "roman": ["..."], "english": ["..."] } with the EXACT same array length as input.',
            },
            {
              role: 'user',
              content: JSON.stringify({ texts: originalSegments.map((s) => s.text) }),
            },
          ],
        }),
      }),
      '[DualLanguageProcessor]'
    );

    if (res.ok) {
      const data = await res.json();
      const raw = data?.choices?.[0]?.message?.content || '';
      const parsed = JSON.parse(raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());
      if (Array.isArray(parsed?.roman) && parsed.roman.length === originalSegments.length) {
        const finalSegments = originalSegments.map((seg, idx) => ({
          ...seg,
          text: stripHallucinationsAndStutters(String(parsed.roman[idx] || seg.text)),
        }));
        const englishSemanticSegments =
          Array.isArray(parsed?.english) && parsed.english.length === originalSegments.length
            ? parsed.english.map((t: unknown, idx: number) => String(t || finalSegments[idx].text).trim())
            : finalSegments.map((s) => s.text);

        const rebuiltWords: HinglishTimedWord[] = [];
        for (const seg of finalSegments) {
          const tokens = seg.text.split(/\s+/).filter(Boolean);
          const span = Math.max(0.2, seg.end - seg.start);
          const step = span / Math.max(1, tokens.length);
          tokens.forEach((word, i) => {
            rebuiltWords.push({
              word,
              start: Math.round((seg.start + i * step) * 100) / 100,
              end: Math.round((seg.start + (i + 1) * step) * 100) / 100,
            });
          });
        }

        const romanizedTranscript = finalSegments.map((s) => s.text).join(' ');
        const englishSemanticTranscript = englishSemanticSegments.join(' ');
        return {
          original_transcript: originalTranscript,
          romanized_transcript: romanizedTranscript,
          english_semantic_transcript: englishSemanticTranscript,
          transcript: romanizedTranscript,
          segments: finalSegments,
          englishSemanticSegments,
          words: rebuiltWords,
        };
      }
    }
  } catch (err) {
    console.warn('[DualLanguageProcessor] Falling back to rule-based cleanup:', err);
  }

  return {
    original_transcript: originalTranscript,
    romanized_transcript: originalTranscript,
    english_semantic_transcript: originalTranscript,
    transcript: originalTranscript,
    segments: originalSegments,
    englishSemanticSegments: originalSegments.map((s) => s.text),
    words: params.words,
  };
}
