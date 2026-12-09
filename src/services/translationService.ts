import { SupportedLanguage } from '../types/domain';
import { RateLimiter, TTLCache } from './cache';
import { stripUnsafeMarkup } from './sanitize';

const translationCache = new TTLCache<string>(180_000);
const translateLimiter = new RateLimiter(30, 60_000);

const PHRASE_DICTIONARY: Record<Exclude<SupportedLanguage, 'en'>, Array<[string, string]>> = {
  hi: [
    ['Dispatched', 'भेजा गया'],
    ['with', 'के साथ'],
    ['Estimated arrival in', 'अनुमानित पहुँच समय'],
    ['minutes', 'मिनट'],
    ['Safe bypass corridor routed around', 'सुरक्षित वैकल्पिक मार्ग बनाया गया:'],
    ['Direct elevated corridor clear of active flood zones.', 'सक्रिय बाढ़ क्षेत्रों से दूर सुरक्षित ऊँचा मार्ग स्पष्ट है।'],
    ['Flagged', 'चिह्नित किए गए'],
    ['active flood polygons', 'सक्रिय बाढ़ क्षेत्र'],
    ['Delivered', 'सफलतापूर्वक पहुँचाया गया'],
    ['water', 'पानी किट'],
    ['food', 'भोजन पैकेट'],
    ['medicine', 'दवाइयाँ'],
    ['blankets', 'कंबल'],
    ['fuel', 'ईंधन']
  ],
  ta: [
    ['Dispatched', 'அனுப்பப்பட்டது'],
    ['with', 'உடன்'],
    ['Estimated arrival in', 'மதிப்பிடப்பட்ட வருகை நேரம்'],
    ['minutes', 'நிமிடங்கள்'],
    ['Safe bypass corridor routed around', 'பாதுகாப்பான மாற்று வழி அமைக்கப்பட்டது:'],
    ['Direct elevated corridor clear of active flood zones.', 'வெள்ளப் பகுதிகளைத் தவிர்த்து நேரடி பாதுகாப்பான வழி தெளிவாக உள்ளது.'],
    ['Flagged', 'அடையாளம் காணப்பட்டது'],
    ['active flood polygons', 'செயலில் உள்ள வெள்ளப் பகுதிகள்'],
    ['Delivered', 'பாதுகாப்பாக ஒப்படைக்கப்பட்டது'],
    ['water', 'குடிநீர் தொகுப்புகள்'],
    ['food', 'உணவுப் பொட்டலங்கள்'],
    ['medicine', 'மருந்துகள்'],
    ['blankets', 'போர்வைகள்'],
    ['fuel', 'எரிபொருள்']
  ]
};

export function hasCloudTranslationKey(): boolean {
  const key = import.meta.env.VITE_GOOGLE_TRANSLATE_API_KEY;
  return Boolean(key && !String(key).includes('your_'));
}

function localDictionaryTranslate(text: string, targetLang: SupportedLanguage): string {
  if (targetLang === 'en') return text;
  let translated = text;
  for (const [enPhrase, localized] of PHRASE_DICTIONARY[targetLang]) {
    const escaped = enPhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    translated = translated.replace(new RegExp(escaped, 'gi'), localized);
  }
  return translated;
}

/**
 * Translates dynamic agent alerts and explanations via Google Cloud Translation API
 * or falls back cleanly to cached localized dictionary translation.
 */
export async function translateDynamicText(
  text: string,
  targetLang: SupportedLanguage
): Promise<string> {
  const clean = stripUnsafeMarkup(text);
  if (!clean || targetLang === 'en') return clean;

  const cacheKey = `${targetLang}:${clean}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  if (hasCloudTranslationKey() && translateLimiter.allow()) {
    try {
      const apiKey = encodeURIComponent(import.meta.env.VITE_GOOGLE_TRANSLATE_API_KEY as string);
      const res = await fetch(
        `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            q: clean,
            source: 'en',
            target: targetLang,
            format: 'text'
          })
        }
      );

      if (res.ok) {
        const data = (await res.json()) as {
          data?: { translations?: Array<{ translatedText?: string }> };
        };
        const out = stripUnsafeMarkup(data.data?.translations?.[0]?.translatedText ?? '');
        if (out) {
          translationCache.set(cacheKey, out);
          return out;
        }
      }
    } catch {
      // Fallback below
    }
  }

  const fallback = localDictionaryTranslate(clean, targetLang);
  translationCache.set(cacheKey, fallback, 30_000);
  return fallback;
}
