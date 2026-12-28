import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { motion } from "motion/react";
import { FaMicrophone, FaStop } from "react-icons/fa";
import { useSelector } from "react-redux";
import femaleVideo from "../assets/Videos/female-ai.mp4";
import maleVideo from "../assets/Videos/male-ai.mp4";
import Timer from "./Timer";
import { ServerUrl } from "../config";

const LEAD_INS = ["Alright, next question.", "Okay, let's move on.", "Good. Here's the next one.", "Now, one more."];
const INTRO = "I'll ask you a few questions. Just answer naturally, and take your time. Let's begin.";
const DSA_INTRO =
  "I'll give you a problem. Explain your approach out loud first, then write the code. I may ask why you chose it.";

/* ---------- Indian-accent voice helpers (browser backup voice) ---------- */
const loadVoices = () =>
  new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const existing = synth.getVoices();
    if (existing.length) return resolve(existing);
    const onChange = () => {
      synth.removeEventListener("voiceschanged", onChange);
      resolve(synth.getVoices());
    };
    synth.addEventListener("voiceschanged", onChange);
    setTimeout(() => resolve(synth.getVoices()), 1500);
  });

const pickIndianVoice = (voices) => {
  const female = /neerja|heera|veena|swara|female|google/i;
  const male = /ravi|prabhat|rishi|madhur|male(?!.*female)/i;
  const enIN = voices.filter((v) => /en[-_]IN/i.test(v.lang) || /india/i.test(v.name));
  const hiIN = voices.filter((v) => /hi[-_]IN/i.test(v.lang));
  return (
    enIN.find((v) => female.test(v.name) && !male.test(v.name)) ||
    enIN[0] ||
    hiIN.find((v) => female.test(v.name) && !male.test(v.name)) ||
    hiIN[0] ||
    voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
    voices.find((v) => v.lang?.startsWith("en")) ||
    null
  );
};

const formatClock = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
};

function Step2Interview({ interviewData, onFinish }) {
  const {
    interviewId,
    questions = [],
    mode,
    domain,
    durationMinutes,
    followUpTime = 90,
  } = interviewData || {};
  const isDsa = mode === "DSA";
  const { userData } = useSelector((state) => state.user);
  const interviewer = userData?.settings?.interviewer === "male" ? "male" : "female";

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [code, setCode] = useState("");
  const [followUpText, setFollowUpText] = useState("");
  const [subtitle, setSubtitle] = useState("");
  // speaking | answering | submitting | followUpSpeaking | followUp | followUpSubmitting | feedback
  const [phase, setPhase] = useState("speaking");
  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [micReady, setMicReady] = useState(true); // false when the server has no Whisper key
  const [error, setError] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState(false);
  const [timeUp, setTimeUp] = useState(false);

  // Full 1-hour interview: one overall countdown
  const [deadline] = useState(() => (durationMinutes ? Date.now() + durationMinutes * 60 * 1000 : null));
  const [globalLeft, setGlobalLeft] = useState(durationMinutes ? durationMinutes * 60 : null);

  const videoRef = useRef(null);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);
  const pendingResolveRef = useRef(null);
  const speechIdRef = useRef(0);
  const startTimeRef = useRef(0);
  const submitRef = useRef(null);
  const timeUpHandlerRef = useRef(null);
  const timeUpRef = useRef(false);
  const finishingRef = useRef(false);
  const lockRef = useRef(false); // blocks double-submit (button click + timer hitting 0)

  const question = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;
  const inFollowUp = phase === "followUpSpeaking" || phase === "followUp" || phase === "followUpSubmitting";
  const canAnswer = phase === "answering" || phase === "followUp";

  /* ---------- AI voice ---------- */
  const stopSpeaking = () => {
    speechIdRef.current++;
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audioRef.current = null;
    }
    pendingResolveRef.current?.();
    pendingResolveRef.current = null;
    window.speechSynthesis?.cancel();
    videoRef.current?.pause();
  };

  // 1st choice: free Indian-English neural voice from our server
  const playServerVoice = async (text, id) => {
    const res = await axios.post(
      ServerUrl + "/api/interview/speak",
      { text, gender: interviewer },
      { withCredentials: true, responseType: "arraybuffer", timeout: 20000 }
    );
    if (id !== speechIdRef.current) return;

    const url = URL.createObjectURL(new Blob([res.data], { type: "audio/mpeg" }));
    const audio = new Audio(url);
    audioRef.current = audio;

    try {
      await new Promise((resolve, reject) => {
        pendingResolveRef.current = resolve;
        audio.onplay = () => videoRef.current?.play().catch(() => {});
        audio.onended = resolve;
        audio.onerror = () => reject(new Error("Audio playback failed"));
        audio.play().catch(reject);
      });
    } finally {
      URL.revokeObjectURL(url);
      if (audioRef.current === audio) audioRef.current = null;
      pendingResolveRef.current = null;
    }
  };

  // Backup: the browser's own voice, one sentence at a time
  const speakChunk = (text, voice) =>
    new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = "en-IN";
      }
      utterance.rate = 0.92;

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        clearTimeout(safety);
        resolve();
      };
      const safety = setTimeout(done, Math.max(4000, text.split(/\s+/).length * 700));

      utterance.onstart = () => videoRef.current?.play().catch(() => {});
      utterance.onend = done;
      utterance.onerror = done;
      window.speechSynthesis.speak(utterance);
    });

  const speakWithBrowser = async (text, id) => {
    const synth = window.speechSynthesis;
    if (!synth) return;

    synth.cancel();
    const voice = pickIndianVoice(await loadVoices());
    await new Promise((r) => setTimeout(r, 250));
    if (id !== speechIdRef.current) return;

    const sentences = text.match(/[^.?!]+[.?!]*/g) || [text];
    for (const sentence of sentences) {
      if (!sentence.trim()) continue;
      await speakChunk(sentence.trim(), voice);
      if (id !== speechIdRef.current) return;
    }
  };

  const speak = async (text) => {
    stopSpeaking();
    const id = speechIdRef.current;
    try {
      await playServerVoice(text, id);
    } catch (err) {
      if (id !== speechIdRef.current) return;
      console.warn("Server voice unavailable, using browser voice:", err.message);
      await speakWithBrowser(text, id);
    }
    if (id === speechIdRef.current) videoRef.current?.pause();
  };

  /* ---------- Finish ---------- */
  const releaseStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  // Stops recording and throws the audio away (used when the interview ends)
  const cancelRecording = () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.stop();
    }
    recorderRef.current = null;
    chunksRef.current = [];
    releaseStream();
    setRecording(false);
  };

  const finishNow = async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    stopSpeaking();
    cancelRecording();
    setFinishing(true);
    setFinishError(false);
    try {
      const report = await axios.post(
        ServerUrl + "/api/interview/finish",
        { interviewId },
        { withCredentials: true }
      );
      onFinish(report.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Could not load your report. Please try again.");
      finishingRef.current = false;
      setFinishError(true);
    }
  };

  const advance = async () => {
    if (isLast) return finishNow();
    setError("");
    setAnswer("");
    setCode("");
    setFollowUpText("");
    setPhase("speaking");
    lockRef.current = false;
    setCurrentIndex((i) => i + 1);
  };

  /* ---------- Is voice input set up on the server? ---------- */
  useEffect(() => {
    const check = async () => {
      try {
        const res = await axios.get(ServerUrl + "/api/interview/voice-status", { withCredentials: true });
        setMicReady(Boolean(res.data?.transcription?.configured));
      } catch {
        // if the check fails, leave the mic enabled and let the real request report any problem
      }
    };
    check();
  }, []);

  /* ---------- Ask each question ---------- */
  useEffect(() => {
    if (!question) return;
    let cancelled = false;
    const stale = () => cancelled || timeUpRef.current;

    (async () => {
      if (currentIndex === 0) {
        const intro = isDsa ? DSA_INTRO : INTRO;
        setSubtitle(intro);
        await speak(intro);
        if (stale()) return;
      }
      setSubtitle(isDsa ? "Take a look at the problem on the right." : question.question);
      const lead = LEAD_INS[(currentIndex - 1) % LEAD_INS.length];
      await speak(currentIndex === 0 ? question.question : `${lead} ${question.question}`);
      if (stale()) return;

      setTimeLeft(question.timeLimit);
      startTimeRef.current = Date.now();
      setPhase("answering");
    })();

    return () => {
      cancelled = true;
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  /* ---------- Per-question / follow-up countdown ---------- */
  useEffect(() => {
    if (!canAnswer) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [canAnswer, phase]);

  useEffect(() => {
    if (canAnswer && timeLeft === 0) {
      submitRef.current?.();
    }
  }, [timeLeft, canAnswer]);

  /* ---------- Overall 1-hour countdown ---------- */
  useEffect(() => {
    if (!deadline) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setGlobalLeft(left);
      if (left === 0) {
        clearInterval(id);
        timeUpHandlerRef.current?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  /* ---------- Mic: record the voice, then Whisper turns it into text ---------- */
  // Stops the recorder and returns the recorded audio (or null if nothing was recording)
  const stopRecorder = () =>
    new Promise((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === "inactive") {
        releaseStream();
        return resolve(null);
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        chunksRef.current = [];
        recorderRef.current = null;
        releaseStream();
        setRecording(false);
        resolve(blob);
      };
      recorder.stop();
    });

  const transcribeBlob = async (blob) => {
    if (!blob || blob.size < 1000) return "";
    setTranscribing(true);
    try {
      const form = new FormData();
      form.append("audio", blob, "answer");
      // The question gives Whisper context, so technical words are spelled correctly
      form.append("prompt", question?.question?.slice(0, 300) || "");
      const res = await axios.post(ServerUrl + "/api/interview/transcribe", form, {
        withCredentials: true,
        timeout: 40000,
      });
      if (res.data.noSpeech) {
        setError("We could not hear anything. Move closer to the microphone and try again, or type your answer.");
      }
      return res.data.text || "";
    } catch (err) {
      setError(err.response?.data?.message || "Could not transcribe your voice. Please type your answer.");
      return "";
    } finally {
      setTranscribing(false);
    }
  };

  const toggleMic = async () => {
    if (!canAnswer || transcribing) return;
    setError("");

    if (recording) {
      const blob = await stopRecorder();
      const spoken = await transcribeBlob(blob);
      if (spoken) setAnswer((prev) => (prev + " " + spoken).trim());
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording isn't supported in this browser. Please type your answer.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
    } catch (err) {
      releaseStream();
      setError(
        err.name === "NotAllowedError"
          ? "Microphone access is blocked. Allow it in your browser settings, or type your answer."
          : "Could not start the microphone. Please type your answer."
      );
    }
  };

  // If the candidate presses Submit (or time runs out) while still recording,
  // finish the recording first so the spoken words are not lost.
  const collectAnswer = async () => {
    if (!recorderRef.current) return answer;
    const spoken = await transcribeBlob(await stopRecorder());
    const full = (answer + " " + spoken).trim();
    setAnswer(full);
    return full;
  };

  useEffect(
    () => () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;
        recorder.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    },
    []
  );

  /* ---------- Submit the main answer ---------- */
  const failAndRetry = (err, fallbackMessage, resumePhase) => {
    console.error(err);
    setError(err.response?.data?.message || fallbackMessage);
    lockRef.current = false;
    setPhase(resumePhase);
    // If time already ran out, give a little time back so the user can retry
    setTimeLeft((t) => (t === 0 ? 15 : t));
  };

  const handleSubmit = async () => {
    if (lockRef.current || phase !== "answering") return;
    lockRef.current = true;
    setError("");
    setPhase("submitting");
    const finalAnswer = await collectAnswer();

    const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000);
    const timeTaken = Math.min(elapsed, question.timeLimit);

    try {
      const result = await axios.post(
        ServerUrl + "/api/interview/submit-answer",
        { interviewId, questionIndex: currentIndex, answer: finalAnswer, code: isDsa ? code : undefined, timeTaken },
        { withCredentials: true }
      );
      if (timeUpRef.current) return finishNow();

      const { followUp, feedback } = result.data;

      if (followUp) {
        // A real interviewer probes: ask "why" before moving on
        setFollowUpText(followUp);
        setSubtitle(followUp);
        setAnswer("");
        setPhase("followUpSpeaking");
        await speak(followUp);
        if (timeUpRef.current) return;

        setTimeLeft(followUpTime);
        startTimeRef.current = Date.now();
        lockRef.current = false;
        setPhase("followUp");
        return;
      }

      setPhase("feedback");
      setSubtitle(feedback);
      await speak(feedback);
      if (timeUpRef.current) return;
      await advance();
    } catch (err) {
      failAndRetry(err, "Something went wrong. Please try again.", "answering");
    }
  };

  /* ---------- Submit the follow-up answer ---------- */
  const handleFollowUpSubmit = async () => {
    if (lockRef.current || phase !== "followUp") return;
    lockRef.current = true;
    setError("");
    setPhase("followUpSubmitting");
    const finalAnswer = await collectAnswer();

    try {
      const result = await axios.post(
        ServerUrl + "/api/interview/submit-follow-up",
        { interviewId, questionIndex: currentIndex, answer: finalAnswer },
        { withCredentials: true }
      );
      if (timeUpRef.current) return finishNow();

      setPhase("feedback");
      setSubtitle(result.data.feedback);
      await speak(result.data.feedback);
      if (timeUpRef.current) return;
      await advance();
    } catch (err) {
      failAndRetry(err, "Something went wrong. Please try again.", "followUp");
    }
  };

  useEffect(() => {
    submitRef.current = phase === "followUp" ? handleFollowUpSubmit : handleSubmit;
    // When the hour ends: submit what the candidate has typed, then show the report
    timeUpHandlerRef.current = () => {
      timeUpRef.current = true;
      setTimeUp(true);
      if (phase === "answering" || phase === "followUp") {
        submitRef.current?.();
      } else if (phase !== "submitting" && phase !== "followUpSubmitting") {
        finishNow();
      }
    };
  });

  /* ---------- Render ---------- */
  if (!question) {
    return <div className="p-10 text-center text-gray-500">No questions available.</div>;
  }

  const statusLabel = transcribing ? "Transcribing..." : {
    speaking: "AI Speaking",
    answering: "Your Turn",
    submitting: "Evaluating...",
    followUpSpeaking: "Follow-up Question",
    followUp: "Your Turn (Follow-up)",
    followUpSubmitting: "Evaluating...",
    feedback: "AI Feedback",
  }[phase];

  const phaseTotal = inFollowUp ? followUpTime : question.timeLimit;
  const timerValue = canAnswer ? timeLeft : phaseTotal;
  const lowGlobal = globalLeft !== null && globalLeft <= 300;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-6xl min-h-[80vh] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: AI video + status */}
        <div className="w-full lg:w-[35%] bg-white flex flex-col items-center p-6 space-y-6 border-b lg:border-b-0 lg:border-r border-gray-200">
          <div className="w-full max-w-md rounded-2xl overflow-hidden shadow-xl">
            <video
              ref={videoRef}
              src={interviewer === "male" ? maleVideo : femaleVideo}
              muted
              loop
              playsInline
              preload="auto"
              className="w-full h-auto object-cover"
            />
          </div>

          {subtitle && (
            <div className="w-full max-w-md bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm">
              <p className="text-gray-700 text-sm font-medium text-center leading-relaxed">{subtitle}</p>
            </div>
          )}

          <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-md p-6 space-y-5">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500">Interview Status</span>
              <span className="text-sm font-semibold text-emerald-600">{statusLabel}</span>
            </div>

            <div className="h-px bg-gray-200"></div>

            <div className="flex justify-center">
              <Timer timeLeft={timerValue} totalTime={phaseTotal} />
            </div>

            <div className="h-px bg-gray-200"></div>

            <div className="grid grid-cols-2 gap-6 text-center">
              <div>
                <span className="text-2xl font-bold text-emerald-600">{currentIndex + 1}</span>
                <span className="text-xs text-gray-400 ml-1">Current Question</span>
              </div>
              <div>
                <span className="text-2xl font-bold text-emerald-600">{questions.length}</span>
                <span className="text-xs text-gray-400 ml-1">Total Questions</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: question + answer */}
        <div className="flex-1 flex flex-col p-4 sm:p-6 md:p-8 min-w-0">
          <div className="flex items-center justify-between gap-3 mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-emerald-600">
              {isDsa ? "DSA Mock Test" : mode === "Domain" ? `${domain} Interview` : "AI Smart Interview"}
            </h2>
            {globalLeft !== null && (
              <span
                className={`text-sm font-semibold px-3 py-1 rounded-full border ${
                  lowGlobal ? "text-red-600 border-red-200 bg-red-50" : "text-gray-600 border-gray-200 bg-gray-50"
                }`}
              >
                Time left {formatClock(globalLeft)}
              </span>
            )}
          </div>

          <div className="mb-4 bg-gray-50 p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <p className="text-xs sm:text-sm text-gray-400">
                Question {currentIndex + 1} of {questions.length}
              </p>
              {question.difficulty && (
                <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full capitalize">
                  {question.difficulty}
                </span>
              )}
              {question.category && (
                <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full capitalize">
                  {question.category}
                </span>
              )}
            </div>
            <div className="text-base sm:text-lg font-semibold text-gray-800 leading-relaxed whitespace-pre-line max-h-64 overflow-y-auto">
              {question.question}
            </div>
          </div>

          {followUpText && (
            <div className="mb-4 bg-emerald-50 border border-emerald-200 p-4 rounded-2xl">
              <p className="text-xs font-semibold text-emerald-700 mb-1">Follow-up</p>
              <p className="text-gray-800 font-medium">{followUpText}</p>
            </div>
          )}

          <div className="flex-1 flex flex-col gap-3 min-h-0">
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={!canAnswer || transcribing}
              placeholder={
                inFollowUp
                  ? "Explain your reasoning..."
                  : isDsa
                  ? "Explain your approach: idea, data structure, time and space complexity..."
                  : "Type your answer here..."
              }
              className={`bg-gray-100 p-4 sm:p-6 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 transition text-gray-800 disabled:opacity-60 ${
                isDsa && !inFollowUp ? "h-32" : "flex-1 min-h-40"
              }`}
            />

            {isDsa && !inFollowUp && (
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Tab") {
                    e.preventDefault();
                    const { selectionStart: start, selectionEnd: end } = e.target;
                    const next = code.slice(0, start) + "  " + code.slice(end);
                    setCode(next);
                    requestAnimationFrame(() => {
                      e.target.selectionStart = e.target.selectionEnd = start + 2;
                    });
                  }
                }}
                disabled={!canAnswer}
                spellCheck={false}
                placeholder="// Write your code here (any language)"
                className="flex-1 min-h-48 bg-gray-900 text-green-300 font-mono text-sm p-4 sm:p-6 rounded-2xl resize-none outline-none border border-gray-700 focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
              />
            )}
          </div>

          {!micReady && (
            <p className="text-amber-600 text-sm mt-3">Voice input is not set up on the server yet, so please type your answers.</p>
          )}
          {recording && (
            <p className="text-red-500 text-sm mt-3">Recording... speak your answer, then click the square to stop.</p>
          )}
          {transcribing && <p className="text-emerald-600 text-sm mt-3">Transcribing your answer...</p>}
          {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
          {finishing && !finishError && (
            <p className="text-emerald-600 text-sm mt-3">
              {timeUp ? "Time is up. Preparing your report..." : "Preparing your report..."}
            </p>
          )}

          <div className="flex items-center gap-4 mt-6">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={toggleMic}
              disabled={!canAnswer || transcribing || !micReady}
              title={micReady ? undefined : "Voice input is not set up on the server. Please type your answer."}
              className={`w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full text-white shadow-lg disabled:opacity-50 cursor-pointer ${
                recording ? "bg-red-500 animate-pulse" : "bg-black"
              }`}
              aria-label={recording ? "Stop recording" : "Start recording"}
            >
              {transcribing ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : recording ? (
                <FaStop />
              ) : (
                <FaMicrophone />
              )}
            </motion.button>

            {finishError ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={finishNow}
                className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 sm:py-4 rounded-2xl font-semibold shadow-lg cursor-pointer"
              >
                Retry Loading Report
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={phase === "followUp" ? handleFollowUpSubmit : handleSubmit}
                disabled={!canAnswer}
                className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 sm:py-4 rounded-2xl font-semibold shadow-lg hover:opacity-90 transition disabled:opacity-60 cursor-pointer"
              >
                {phase === "submitting" || phase === "followUpSubmitting"
                  ? "Evaluating..."
                  : phase === "followUp"
                  ? "Submit Follow-up"
                  : "Submit Answer"}
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Step2Interview;
