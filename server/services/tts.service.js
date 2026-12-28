import { edgeSpeech } from "./edgeTts.service.js";
import { elevenLabsSpeech, isElevenLabsConfigured } from "./elevenlabs.service.js";

// Which voice speaks:
//   1. ElevenLabs, when ELEVENLABS_API_KEY is set (TTS_PROVIDER=edge turns it off)
//   2. the free Edge voice, used when ElevenLabs is off or fails
// If ElevenLabs reports a bad key or no credits left, it is paused for an hour so interviews
// do not slow down waiting for a service that will keep failing.

const PAUSE_MS = 60 * 60 * 1000;
const PAUSE_ON_STATUS = [401, 402, 403, 429];
const CACHE_LIMIT = 100;
const CACHE_MAX_TEXT = 300;

let elevenPausedUntil = 0;
const cache = new Map(); // short, repeated phrases are kept so they do not use up your ElevenLabs characters again

export const resetTtsState = () => {
  elevenPausedUntil = 0;
  cache.clear();
};

const elevenAllowed = () =>
  isElevenLabsConfigured() && (process.env.TTS_PROVIDER || "auto").toLowerCase() !== "edge";

export const getTtsInfo = () => {
  const allowed = elevenAllowed();
  const paused = allowed && Date.now() < elevenPausedUntil;
  const usingEleven = allowed && !paused;
  return {
    provider: usingEleven ? "elevenlabs" : "edge",
    fallback: usingEleven ? "edge" : null,
    elevenLabsPaused: paused,
  };
};

const remember = (key, value) => {
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value);
  cache.set(key, value);
};

// Returns { audio, provider }
export const synthesizeSpeech = async (text, gender = "female") => {
  const g = gender === "male" ? "male" : "female";
  const cacheable = text.length <= CACHE_MAX_TEXT;
  const primary = getTtsInfo().provider;

  const hit = cacheable && cache.get(`${primary}:${g}:${text}`);
  if (hit) return { audio: hit, provider: primary };

  if (primary === "elevenlabs") {
    try {
      const audio = await elevenLabsSpeech(text, g);
      if (cacheable) remember(`elevenlabs:${g}:${text}`, audio);
      return { audio, provider: "elevenlabs" };
    } catch (error) {
      console.error("ElevenLabs failed, using the free voice instead:", error.message);
      if (PAUSE_ON_STATUS.includes(error.status)) elevenPausedUntil = Date.now() + PAUSE_MS;
    }
  }

  const audio = await edgeSpeech(text, g);
  if (primary === "edge" && cacheable) remember(`edge:${g}:${text}`, audio);
  return { audio, provider: "edge" };
};
