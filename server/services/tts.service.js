import { Communicate } from "edge-tts-universal";

// Free Microsoft Edge neural voices (Indian English). No API key needed.
const VOICES = {
  female: "en-IN-NeerjaNeural",
  male: "en-IN-PrabhatNeural",
};

const TIMEOUT_MS = 15000;

export const synthesizeSpeech = async (text, gender = "female") => {
  const voice = VOICES[gender] || VOICES.female;

  const generate = async () => {
    const communicate = new Communicate(text, { voice, rate: "-5%" });
    const chunks = [];
    for await (const chunk of communicate.stream()) {
      if (chunk.type === "audio" && chunk.data) chunks.push(Buffer.from(chunk.data));
    }
    if (chunks.length === 0) throw new Error("No audio received from the voice service.");
    return Buffer.concat(chunks);
  };

  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Voice service timed out.")), TIMEOUT_MS);
  });

  try {
    return await Promise.race([generate(), timeout]);
  } finally {
    clearTimeout(timer);
  }
};
