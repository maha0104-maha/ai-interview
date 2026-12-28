import fs from "fs";
import { extractPdfText } from "../services/pdf.service.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";
import Schedule from "../models/schedule.model.js";
import CompanyRun from "../models/companyRun.model.js";
import { getRoundConfig, PASS_SCORE } from "../config/companies.js";
import { applyRoundResult } from "../services/rounds.service.js";
import { askAi } from "../services/openRouter.service.js";
import { getTtsInfo, synthesizeSpeech } from "../services/tts.service.js";
import { getWhisperInfo, transcribeAudio } from "../services/whisper.service.js";

/* -------------------------------- constants -------------------------------- */
// Credits are OFF while testing. To charge credits later, set CREDITS_ENABLED=true in server/.env
const CREDITS_ENABLED = process.env.CREDITS_ENABLED === "true";
const FULL_INTERVIEW_MINUTES = 60;
const FOLLOW_UP_TIME = 90; // seconds to answer a follow-up question

export const DOMAINS = [
  "Machine Learning",
  "Agentic AI",
  "Generative AI & LLMs",
  "Data Science",
  "Web Development",
  "System Design",
  "Databases & SQL",
  "Operating Systems & Networks",
  "Cloud & DevOps",
];

const DOMAIN_HINTS = {
  "Machine Learning":
    "Cover topics like bias-variance, overfitting, evaluation metrics, feature engineering, regularization, and deploying models.",
  "Agentic AI":
    "Cover topics like tool calling, planning and reasoning loops, memory, multi-agent coordination, guardrails, failure handling, and evaluating agents.",
  "Generative AI & LLMs":
    "Cover topics like transformers, prompting, RAG, embeddings, fine-tuning, hallucinations, and evaluation.",
};

// How many questions, how long each may take, and what it costs, per mode.
const getPlan = (mode, full) => {
  const spread = (n, seconds) => Array(n).fill(seconds);
  if (mode === "DSA") {
    return full
      ? { count: 3, limits: spread(3, 900), difficulty: ["easy", "medium", "hard"], cost: 100 }
      : { count: 2, limits: [600, 900], difficulty: ["easy", "medium"], cost: 50 };
  }
  if (mode === "Domain") {
    return full
      ? { count: 10, limits: spread(10, 180), cost: 100 }
      : { count: 5, limits: [90, 90, 120, 120, 150], cost: 50 };
  }
  // HR / Technical
  return full
    ? { count: 12, limits: spread(12, 240), cost: 100 }
    : { count: 5, limits: [60, 60, 90, 90, 120], difficulty: ["easy", "easy", "medium", "medium", "hard"], cost: 50 };
};

const difficultyFor = (index, count) => {
  const ratio = count > 1 ? index / (count - 1) : 0;
  return ratio < 0.34 ? "easy" : ratio < 0.75 ? "medium" : "hard";
};

// The model sometimes wraps JSON in ```json fences; strip them before parsing.
const parseJson = (text) => JSON.parse(text.replace(/```json|```/g, "").trim());

const clampScore = (n) => Math.max(0, Math.min(10, Number(n) || 0));
const round1 = (n) => Math.round(n * 10) / 10;

const removeFile = (filepath) => {
  if (filepath && fs.existsSync(filepath)) fs.unlinkSync(filepath);
};

/* ---------------------------------- RESUME --------------------------------- */
export const analyzeResume = async (req, res) => {
  const filepath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Resume required" });
    }

    const resumeText = await extractPdfText(filepath);

    if (!resumeText) {
      return res.status(400).json({ message: "Could not read any text from this PDF." });
    }

    const messages = [
      {
        role: "system",
        content: `
Extract structured data from resume.

Return strictly JSON:

{
  "role": "string",
  "experience": "string",
  "projects": ["project1", "project2"],
  "skills": ["skill1", "skill2"]
}
`,
      },
      { role: "user", content: resumeText },
    ];

    const parsed = parseJson(await askAi(messages));

    return res.status(200).json({
      role: parsed.role || "",
      experience: parsed.experience || "",
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      resumeText,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to analyze resume: ${error.message}` });
  } finally {
    removeFile(filepath);
  }
};

/* ----------------------------- QUESTION GENERATION -------------------------- */
// HR / Technical: your original prompt, one question per line, 15-25 words each.
const generateLineQuestions = async ({ userPrompt, count }) => {
  const progression =
    count === 5
      ? `Question 1 → easy
Question 2 → easy
Question 3 → medium
Question 4 → medium
Question 5 → hard`
      : `Start easy, then medium, and end with hard. Difficulty must increase gradually across the ${count} questions.`;

  const messages = [
    {
      role: "system",
      content: `
You are a real human interviewer conducting a professional interview.

Speak in simple, natural English as if you are directly talking to the candidate.

Generate exactly ${count} interview questions.

Strict Rules:
- Each question must contain between 15 and 25 words.
- Each question must be a single complete sentence.
- Do NOT number them.
- Do NOT add explanations.
- Do NOT add extra text before or after.
- One question per line only.
- Keep language simple and conversational.
- Questions must feel practical and realistic.
- Do not repeat the same topic.

Difficulty progression:
${progression}

Make questions based on the candidate's role, experience, interviewMode, projects, skills, and resume details.
`,
    },
    { role: "user", content: userPrompt },
  ];

  const toQuestions = (text) =>
    text
      .split("\n")
      .map((q) => q.trim().replace(/^(\d+[\).:-]|[-*•])\s*/, "")) // drop numbering/bullets if the model adds them
      .filter((q) => q.length > 0);

  const wordCount = (q) => q.split(/\s+/).length;
  const isValid = (arr) =>
    arr.length === count && arr.every((q) => wordCount(q) >= 15 && wordCount(q) <= 25);

  let questions = toQuestions(await askAi(messages));

  // If the AI broke the rules, ask once more and remind it of them.
  if (!isValid(questions)) {
    const retry = await askAi([
      ...messages,
      { role: "assistant", content: questions.join("\n") },
      {
        role: "user",
        content: `That did not follow the rules. Give exactly ${count} questions, one per line, each a single sentence of 15 to 25 words, no numbering and no extra text.`,
      },
    ]);
    const retried = toQuestions(retry);
    if (retried.length >= questions.length) questions = retried;
  }

  return questions.slice(0, count).map((question) => ({ question }));
};

// DSA / Domain: the AI returns JSON so each question can carry extra fields.
const generateJsonQuestions = async ({ mode, domain, userPrompt, plan }) => {
  const { count } = plan;
  let system;

  if (mode === "DSA") {
    system = `
You are a senior software engineer running a real coding interview on data structures and algorithms.

Generate exactly ${count} DSA problems in this difficulty order: ${plan.difficulty.join(", ")}.

Rules:
- Classic interview-style problems suited to the candidate's experience level.
- Write each as plain text with no markdown: a short title, a 2 to 4 sentence statement, one example with input and output, and the key constraints.
- Use a different pattern for each problem (for example arrays and hashing, two pointers, trees, graphs, dynamic programming).
- Do NOT include solutions, hints or complexity.
- If the user message has a Focus line, every problem must come from that focus area.
- If it has a Company line, make the problems typical of that company's interviews.

Return ONLY valid JSON, nothing else:

{ "questions": [ { "question": "Title: ... Problem: ... Example: ... Constraints: ..." } ] }
`;
  } else {
    system = `
You are a senior ${domain} interviewer conducting a real technical interview.

Generate exactly ${count} questions about ${domain}, suited to the candidate's experience level.
${DOMAIN_HINTS[domain] || ""}

Use a mix of these categories, getting harder as the interview goes on:
- "definition": what is X, or the difference between X and Y
- "concept": how or why something works
- "scenario": a realistic situation and what the candidate would do
- "practical": debugging, designing or optimizing something

Rules:
- Each question is one or two sentences, conversational, 15 to 40 words.
- No numbering. Do NOT include answers.
- Do not repeat the same topic.
- Use the candidate's projects and skills for scenario questions when relevant.

Return ONLY valid JSON, nothing else:

{ "questions": [ { "category": "definition|concept|scenario|practical", "question": "..." } ] }
`;
  }

  const messages = [
    { role: "system", content: system },
    { role: "user", content: userPrompt },
  ];

  const attempt = async () => {
    const parsed = parseJson(await askAi(messages));
    const list = Array.isArray(parsed.questions) ? parsed.questions : [];
    return list
      .filter((q) => q && typeof q.question === "string" && q.question.trim())
      .map((q) => ({
        question: q.question.trim(),
        category: typeof q.category === "string" ? q.category.toLowerCase() : undefined,
      }));
  };

  let questions = [];
  try {
    questions = await attempt();
  } catch (error) {
    console.error("Question JSON parse failed, retrying:", error.message);
  }
  if (questions.length < count) {
    try {
      const retried = await attempt();
      if (retried.length > questions.length) questions = retried;
    } catch (error) {
      console.error("Retry failed:", error.message);
    }
  }
  return questions.slice(0, count);
};

export const generateQuestion = async (req, res) => {
  try {
    let { role, experience, mode, domain, fullInterview, scheduleId, runId, roundKey, resumeText, projects, skills } = req.body;

    role = role?.trim();
    experience = experience?.trim();
    mode = mode?.trim();
    domain = domain?.trim();
    let full = fullInterview === true || fullInterview === "true";

    // Started from a company round: the round decides the mode, topic and difficulty (not the browser)
    let run = null;
    let roundCfg = null;
    if (runId) {
      run = await CompanyRun.findOne({ _id: runId, userId: req.userId }).catch(() => null);
      const round = run?.rounds.find((r) => r.key === roundKey);
      roundCfg = run ? getRoundConfig(run.company, roundKey) : null;
      if (!run || !round || !roundCfg) {
        return res.status(404).json({ message: "Round not found." });
      }
      if (roundCfg.type !== "interview") {
        return res.status(400).json({ message: "This round is not an interview round." });
      }
      if (round.status !== "available" && round.status !== "failed") {
        return res.status(400).json({ message: "This round is locked or already passed." });
      }
      mode = roundCfg.mode;
      domain = undefined;
      full = false;
    }

    if (!role || !experience || !mode) {
      return res.status(400).json({ message: "Role, Experience and Mode are required." });
    }
    if (!["HR", "Technical", "DSA", "Domain"].includes(mode)) {
      return res.status(400).json({ message: "Invalid interview mode." });
    }
    if (mode === "Domain" && !DOMAINS.includes(domain)) {
      return res.status(400).json({ message: "Please choose a valid domain." });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const plan = getPlan(mode, full);
    if (roundCfg?.difficulty) {
      plan.difficulty = roundCfg.difficulty;
      plan.count = roundCfg.difficulty.length;
    }
    const cost = CREDITS_ENABLED ? plan.cost : 0;
    if (user.credits < cost) {
      return res
        .status(400)
        .json({ message: `Not enough credits. ${cost} required for this interview.` });
    }

    const projectText = Array.isArray(projects) && projects.length ? projects.join(", ") : "None";
    const skillsText = Array.isArray(skills) && skills.length ? skills.join(", ") : "None";
    const safeResume = resumeText?.trim().slice(0, 6000) || "None";

    const userPrompt = `
Role:${role}
Experience:${experience}
InterviewMode:${mode === "Domain" ? `Domain - ${domain}` : mode}
Projects:${projectText}
Skills:${skillsText},
Resume:${safeResume}${
      roundCfg ? `\nFocus (important):${roundCfg.focus}\nCompany:${run.companyName}` : ""
    }
`;

    const generated =
      mode === "HR" || mode === "Technical"
        ? await generateLineQuestions({ userPrompt, count: plan.count })
        : await generateJsonQuestions({ mode, domain, userPrompt, plan });

    if (generated.length === 0) {
      return res.status(500).json({ message: "AI failed to generate questions. Please try again." });
    }

    const interview = await Interview.create({
      userId: user._id,
      role,
      experience,
      mode,
      domain: mode === "Domain" ? domain : undefined,
      company: run?.companyName,
      runId: run?._id,
      roundKey: roundCfg?.key,
      durationMinutes: full ? FULL_INTERVIEW_MINUTES : undefined,
      resumeText: safeResume,
      questions: generated.map((q, index) => ({
        question: q.question,
        category: q.category,
        difficulty: plan.difficulty?.[index] || difficultyFor(index, generated.length),
        timeLimit: plan.limits[index] ?? plan.limits[plan.limits.length - 1],
      })),
    });

    // Charge only after everything succeeded
    if (cost > 0) {
      user.credits -= cost;
      await user.save();
    }

    // If this interview was started from a scheduled slot, mark that slot as done
    if (scheduleId) {
      try {
        await Schedule.updateOne({ _id: scheduleId, userId: req.userId }, { status: "done" });
      } catch (err) {
        console.error("Could not update schedule:", err.message);
      }
    }

    return res.json({
      interviewId: interview._id,
      creditsLeft: user.credits,
      creditsEnabled: CREDITS_ENABLED,
      userName: user.name,
      mode,
      domain: interview.domain,
      durationMinutes: interview.durationMinutes || null,
      followUpTime: FOLLOW_UP_TIME,
      round: run ? { runId: run._id, key: roundCfg.key, title: roundCfg.title, company: run.companyName } : null,
      questions: interview.questions,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to create interview: ${error.message}` });
  }
};

/* ------------------------------- SUBMIT ANSWER ------------------------------ */
const SCORING_FORMAT = `
Return ONLY valid JSON in this format:

{
  "confidence": number,
  "communication": number,
  "correctness": number,
  "finalScore": number,
  "feedback": "short human feedback"
  FOLLOWUP_FIELD
}
`;

const buildEvaluationPrompt = (mode) => {
  if (mode === "DSA") {
    return `
You are a senior software engineer evaluating a candidate in a real coding interview.
The answer has an "Explanation" (their thinking out loud) and a "Code" section.

Score each from 0 to 10:
1. Confidence – is the thought process clear, structured and confident?
2. Communication – did they explain the approach, trade-offs and complexity in simple clear language?
3. Correctness – is the approach right, does the code logically work, are edge cases handled, and are the stated time and space complexity correct?

Rules:
- Be realistic and unbiased. Do not be generous.
- A missing, wrong or brute-force-only solution with no reasoning scores low.
- finalScore = average of the three, rounded to the nearest whole number.
- feedback: 10 to 15 words, honest and professional, do not repeat the question.
- followUp: ONE question a real interviewer would ask next to probe their reasoning, based on what they actually said or wrote. For example why they chose that data structure or time complexity, the worst case, an edge case, or how to optimize it. Maximum 30 words.
${SCORING_FORMAT.replace("FOLLOWUP_FIELD", ',\n  "followUp": "one probing question"')}`;
  }

  if (mode === "Domain") {
    return `
You are a senior interviewer evaluating a candidate's answer in a real technical interview.

Score each from 0 to 10:
1. Confidence – does the answer sound clear, confident and well-presented?
2. Communication – is it simple, structured and easy to follow?
3. Correctness – is it accurate, relevant and complete, with sound reasoning and real-world awareness?

Rules:
- Be realistic and unbiased. Do not be generous.
- Weak, vague or wrong answers score low. Strong, specific answers score high.
- finalScore = average of the three, rounded to the nearest whole number.
- feedback: 10 to 15 words, honest and professional, do not repeat the question.
- followUp: ONE question a real interviewer would ask next, based on what the candidate actually said, asking why they chose something, how it works underneath, or what happens in an edge case or failure. Maximum 30 words.
${SCORING_FORMAT.replace("FOLLOWUP_FIELD", ',\n  "followUp": "one probing question"')}`;
  }

  // HR / Technical: your original evaluation prompt
  return `
You are a professional human interviewer evaluating a candidate's answer in a real interview.

Evaluate naturally and fairly, like a real person would.

Score the answer in these areas (0 to 10):

1. Confidence – Does the answer sound clear, confident, and well-presented?
2. Communication – Is the language simple, clear, and easy to understand?
3. Correctness – Is the answer accurate, relevant, and complete?

Rules:
- Be realistic and unbiased.
- Do not give random high scores.
- If the answer is weak, score low.
- If the answer is strong and detailed, score high.
- Consider clarity, structure, and relevance.

Calculate:
finalScore = average of confidence, communication, and correctness (rounded to nearest whole number).

Feedback Rules:
- Write natural human feedback.
- 10 to 15 words only.
- Sound like real interview feedback.
- Can suggest improvement if needed.
- Do NOT repeat the question.
- Do NOT explain scoring.
- Keep tone professional and honest.
${SCORING_FORMAT.replace("FOLLOWUP_FIELD", "")}`;
};

export const submitAnswer = async (req, res) => {
  try {
    const { interviewId, questionIndex, answer, code, timeTaken } = req.body;

    const interview = await Interview.findById(interviewId);
    if (!interview || String(interview.userId) !== String(req.userId)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const question = interview.questions[questionIndex];
    if (!question) {
      return res.status(400).json({ message: "Invalid question index." });
    }

    const explanation = typeof answer === "string" ? answer.trim() : "";
    const codeText = typeof code === "string" ? code.trim().slice(0, 6000) : "";
    const isDsa = interview.mode === "DSA";
    const fullAnswer = isDsa
      ? `Explanation:\n${explanation || "(none)"}\n\nCode:\n${codeText || "(none)"}`
      : explanation;

    // No answer
    if (!explanation && !codeText) {
      question.score = 0;
      question.feedback = "You did not submit an answer.";
      question.answer = "";
      await interview.save();
      return res.json({ feedback: question.feedback, followUp: null });
    }

    // Time exceeded
    if (Number(timeTaken) > question.timeLimit + 2) {
      question.score = 0;
      question.feedback = "Time limit exceeded. Answer not evaluated.";
      question.answer = fullAnswer;
      await interview.save();
      return res.json({ feedback: question.feedback, followUp: null });
    }

    const messages = [
      { role: "system", content: buildEvaluationPrompt(interview.mode) },
      {
        role: "user",
        content: `
Question: ${question.question}
Answer: ${fullAnswer}
`,
      },
    ];

    const parsed = parseJson(await askAi(messages));

    question.answer = fullAnswer;
    question.confidence = clampScore(parsed.confidence);
    question.communication = clampScore(parsed.communication);
    question.correctness = clampScore(parsed.correctness);
    question.score = clampScore(parsed.finalScore);
    question.feedback = parsed.feedback || "Thanks for your answer.";

    const wantsFollowUp = interview.mode === "DSA" || interview.mode === "Domain";
    const followUp =
      wantsFollowUp && typeof parsed.followUp === "string" && parsed.followUp.trim()
        ? parsed.followUp.trim()
        : null;
    question.followUp = followUp || undefined;

    await interview.save();

    return res.status(200).json({ feedback: question.feedback, followUp });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to submit answer: ${error.message}` });
  }
};

/* ------------------------------ SUBMIT FOLLOW-UP ---------------------------- */
export const submitFollowUp = async (req, res) => {
  try {
    const { interviewId, questionIndex, answer } = req.body;

    const interview = await Interview.findById(interviewId);
    if (!interview || String(interview.userId) !== String(req.userId)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const question = interview.questions[questionIndex];
    if (!question || !question.followUp) {
      return res.status(400).json({ message: "No follow-up question for this question." });
    }

    // Already evaluated (e.g. a retried request): don't average the score twice
    if (question.followUpFeedback) {
      return res.json({ feedback: question.followUpFeedback });
    }

    const cleanAnswer = typeof answer === "string" ? answer.trim() : "";
    const mainScore = question.score || 0;

    if (!cleanAnswer) {
      question.followUpAnswer = "";
      question.followUpScore = 0;
      question.followUpFeedback = "You did not answer the follow-up question.";
    } else {
      const messages = [
        {
          role: "system",
          content: `
You are a senior interviewer evaluating a candidate's answer to your follow-up question.

Score the follow-up answer from 0 to 10 for how sound and well-reasoned it is. Be realistic, not generous.
A vague answer or one that contradicts their earlier answer scores low. A clear, correct, well-justified answer scores high.

feedback: 10 to 15 words, honest and professional.

Return ONLY valid JSON:

{ "score": number, "feedback": "short feedback" }
`,
        },
        {
          role: "user",
          content: `
Original question: ${question.question}
Candidate's first answer: ${question.answer || "(none)"}
Follow-up question: ${question.followUp}
Follow-up answer: ${cleanAnswer}
`,
        },
      ];
      const parsed = parseJson(await askAi(messages));
      question.followUpAnswer = cleanAnswer;
      question.followUpScore = clampScore(parsed.score);
      question.followUpFeedback = parsed.feedback || "Thanks for explaining.";
    }

    // The question's final score is the average of the main answer and the follow-up
    question.score = round1((mainScore + question.followUpScore) / 2);
    await interview.save();

    return res.json({ feedback: question.followUpFeedback });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to submit follow-up: ${error.message}` });
  }
};

/* ------------------------------ FINISH INTERVIEW ---------------------------- */
// The report for one interview. Used right after finishing and when reopening an old interview.
export const buildReport = (interview) => {
  const total = interview.questions.length;
  const sum = (key) => interview.questions.reduce((acc, q) => acc + (q[key] || 0), 0);
  const avg = (key) => (total ? sum(key) / total : 0);

  return {
    mode: interview.mode,
    domain: interview.domain,
    company: interview.company || null,
    role: interview.role,
    createdAt: interview.createdAt,
    durationMinutes: interview.durationMinutes || null,
    finalScore: Number(avg("score").toFixed(1)),
    confidence: Number(avg("confidence").toFixed(1)),
    communication: Number(avg("communication").toFixed(1)),
    correctness: Number(avg("correctness").toFixed(1)),
    questionWiseScore: interview.questions.map((q) => ({
      question: q.question,
      answer: q.answer || "",
      score: q.score || 0,
      feedback: q.feedback || "",
      confidence: q.confidence || 0,
      communication: q.communication || 0,
      correctness: q.correctness || 0,
      followUp: q.followUp || "",
      followUpAnswer: q.followUpAnswer || "",
      followUpFeedback: q.followUpFeedback || "",
    })),
  };
};

// Reopen the report of any of your past interviews
export const getReport = async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id).catch(() => null);
    if (!interview || String(interview.userId) !== String(req.userId)) {
      return res.status(404).json({ message: "Interview not found." });
    }
    return res.json({ ...buildReport(interview), completed: interview.status === "completed" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Could not load the report: ${error.message}` });
  }
};

export const finishInterview = async (req, res) => {
  try {
    const { interviewId } = req.body;
    const interview = await Interview.findById(interviewId);
    if (!interview || String(interview.userId) !== String(req.userId)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const total = interview.questions.length;
    const sum = (key) => interview.questions.reduce((acc, q) => acc + (q[key] || 0), 0);
    const avg = (key) => (total ? sum(key) / total : 0);

    const finalScore = avg("score");
    interview.finalScore = finalScore;
    interview.status = "completed";

    // Interviews that belong to a company round unlock (or fail) the next step
    let round = null;
    if (interview.runId) {
      const run = await CompanyRun.findOne({ _id: interview.runId, userId: req.userId });
      const entry = run?.rounds.find((r) => r.key === interview.roundKey);
      if (run && entry) {
        if (!interview.roundApplied && entry.status !== "passed" && entry.status !== "locked") {
          round = applyRoundResult(run, interview.roundKey, finalScore, { interviewId: interview._id });
          await run.save();
          interview.roundApplied = true;
        } else {
          // finished before: report the current state without counting it twice
          const next = run.rounds[run.rounds.findIndex((r) => r.key === interview.roundKey) + 1];
          round = {
            runId: String(run._id),
            passed: entry.status === "passed",
            score: entry.score,
            passScore: PASS_SCORE,
            nextTitle: entry.status === "passed" ? next?.title || null : null,
            runCompleted: run.status === "completed",
          };
        }
      }
    }
    await interview.save();

    return res.status(200).json({ round, ...buildReport(interview) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to finish interview: ${error.message}` });
  }
};

/* ----------------------------------- SPEAK ---------------------------------- */
// Turns text into an MP3 using a free Indian-English neural voice.
export const speak = async (req, res) => {
  try {
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      return res.status(400).json({ message: "Text is required." });
    }
    if (text.length > 1500) {
      return res.status(400).json({ message: "Text is too long." });
    }

    const { audio, provider } = await synthesizeSpeech(text, req.body.gender);
    res.set({
      "Content-Type": "audio/mpeg",
      "X-Voice-Provider": provider,
      "Content-Length": audio.length,
      "Cache-Control": "no-store",
    });
    return res.send(audio);
  } catch (error) {
    console.error("TTS error:", error.message);
    return res.status(502).json({ message: `Voice unavailable: ${error.message}` });
  }
};

/* -------------------------------- TRANSCRIBE -------------------------------- */
// Turns the candidate's recorded voice answer into text with Whisper.
export const transcribe = async (req, res) => {
  try {
    if (!req.file || req.file.size < 1000) {
      return res.status(400).json({ message: "No audio was recorded. Please try again." });
    }

    const text = await transcribeAudio({
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
      prompt: typeof req.body.prompt === "string" ? req.body.prompt : "",
    });

    return res.json({ text, noSpeech: text.length === 0 });
  } catch (error) {
    if (error.code === "STT_NOT_CONFIGURED") {
      return res
        .status(503)
        .json({ message: "Voice input is not set up on the server yet. Please type your answer." });
    }
    console.error("Whisper error:", error.message);
    return res.status(502).json({ message: "Could not transcribe your voice. Please try again or type your answer." });
  }
};

/* ------------------------------- VOICE STATUS ------------------------------- */
// Lets the interview screen know which voice features are set up on the server.
export const voiceStatus = (req, res) => {
  return res.json({ speech: getTtsInfo(), transcription: getWhisperInfo() });
};
