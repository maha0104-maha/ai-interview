// ElevenLabs text to speech. Set ELEVENLABS_API_KEY in .env to turn it on.
//
// ELEVENLABS_VOICE_ID        voice for the female video (copy the ID from "My Voices" on elevenlabs.io)
// ELEVENLABS_VOICE_ID_MALE   optional, voice for the male video
// ELEVENLABS_MODEL           default eleven_flash_v2_5 (fast). eleven_multilingual_v2 is the higher quality option.
// ELEVENLABS_BASE_URL        optional, for a regional endpoint

const DEFAULT_FEMALE_VOICE = "21m00Tcm4TlvDq8ikWAM"; // a stock voice, replace it with an Indian English voice you like
const DEFAULT_MALE_VOICE = "JBFqnCBsd6RMkjVDRZzb";
const TIMEOUT_MS = 30000;

const env = (name) => (process.env[name] || "").trim();

export const isElevenLabsConfigured = () => Boolean(env("ELEVENLABS_API_KEY"));

export const elevenLabsSpeech = async (text, gender = "female") => {
  const voiceId =
    gender === "male"
      ? env("ELEVENLABS_VOICE_ID_MALE") || env("ELEVENLABS_VOICE_ID") || DEFAULT_MALE_VOICE
      : env("ELEVENLABS_VOICE_ID") || DEFAULT_FEMALE_VOICE;
  const base = (env("ELEVENLABS_BASE_URL") || "https://api.elevenlabs.io").replace(/\/$/, "");

  const response = await fetch(`${base}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: {
      "xi-api-key": env("ELEVENLABS_API_KEY"),
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: env("ELEVENLABS_MODEL") || "eleven_flash_v2_5",
     voice_settings: {
  stability: 0.42,
  similarity_boost: 0.78,
  style: 0.35,
  use_speaker_boost: true,
},


    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 200);
    const error = new Error(`ElevenLabs request failed (${response.status}): ${detail}`);
    error.status = response.status;
    throw error;
  }

  const audio = Buffer.from(await response.arrayBuffer());
  if (audio.length < 500) throw new Error("ElevenLabs returned no audio.");
  return audio;
};
