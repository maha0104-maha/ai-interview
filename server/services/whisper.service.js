// Speech to text with Whisper. Uses Groq (free tier) if GROQ_API_KEY is set,
// otherwise OpenAI if OPENAI_API_KEY is set. Both use the same request format.

const PROVIDERS = {
  groq: {
    url: "https://api.groq.com/openai/v1/audio/transcriptions",
    model: "whisper-large-v3-turbo",
    key: () => process.env.GROQ_API_KEY,
  },
  openai: {
    url: "https://api.openai.com/v1/audio/transcriptions",
    model: "whisper-1",
    key: () => process.env.OPENAI_API_KEY,
  },
};

const pickProvider = () => {
  for (const name of ["groq", "openai"]) {
    const key = PROVIDERS[name].key();
    if (key && key.trim()) return { ...PROVIDERS[name], apiKey: key.trim() };
  }
  return null;
};

export const isWhisperConfigured = () => pickProvider() !== null;

export const getWhisperInfo = () => {
  for (const name of ["groq", "openai"]) {
    const key = PROVIDERS[name].key();
    if (key && key.trim()) return { configured: true, provider: name };
  }
  return { configured: false, provider: null };
};

// Whisper decides the format from the file extension, so give it a matching one
const extensionFor = (mime) => {
  if (/webm/i.test(mime)) return "webm";
  if (/ogg/i.test(mime)) return "ogg";
  if (/mp4|m4a|aac/i.test(mime)) return "m4a";
  if (/wav/i.test(mime)) return "wav";
  if (/mpeg|mp3/i.test(mime)) return "mp3";
  return "webm";
};

export const transcribeAudio = async ({ buffer, mimetype, prompt }) => {
  const provider = pickProvider();
  if (!provider) {
    const error = new Error("Whisper is not configured.");
    error.code = "STT_NOT_CONFIGURED";
    throw error;
  }

  const baseMime = (mimetype || "audio/webm").split(";")[0];
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: baseMime }), `answer.${extensionFor(baseMime)}`);
  form.append("model", provider.model);
  form.append("language", "en");
  form.append("response_format", "verbose_json"); // includes how sure Whisper is that each part is speech
  form.append("temperature", "0");
  // A short hint of the topic helps Whisper spell technical words correctly
  if (prompt) form.append("prompt", prompt.slice(0, 400));

  const response = await fetch(provider.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${provider.apiKey}` },
    body: form,
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 200);
    throw new Error(`Whisper request failed (${response.status}): ${detail}`);
  }

  const data = await response.json();

  // On silence or background noise Whisper sometimes invents words such as "Thank you."
  // Segments it marks as probably not speech, and is unsure about, are dropped.
  if (Array.isArray(data.segments) && data.segments.length > 0) {
    const kept = data.segments.filter((seg) => !(seg.no_speech_prob > 0.6 && seg.avg_logprob < -1));
    return kept.map((seg) => seg.text).join(" ").replace(/\s+/g, " ").trim();
  }
  return (data.text || "").trim();
};
