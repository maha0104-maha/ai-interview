// Round plans for company-style practice. These follow the TYPICAL shape of each hiring
// process as practice material. The questions are AI-generated, not real company questions.

export const PASS_SCORE = 6; // out of 10, needed to unlock the next round

const aptitude = (key, title) => ({
  key,
  title,
  type: "aptitude",
  count: 10,
  minutes: 20,
  description: "10 multiple-choice questions: quantitative, logical reasoning and verbal. 20 minutes.",
});

const dsa = (key, title, focus, difficulty, description) => ({
  key,
  title,
  type: "interview",
  mode: "DSA",
  focus,
  difficulty,
  description,
});

const behavioral = (key, title, focus, description) => ({
  key,
  title,
  type: "interview",
  mode: "HR",
  focus,
  description,
});

export const COMPANIES = {
  amazon: {
    name: "Amazon",
    tagline: "Online assessment, DSA, dynamic programming and Leadership Principles",
    rounds: [
      aptitude("r1", "Round 1: Online Assessment (Aptitude)"),
      dsa("r2", "Round 2: Basic DSA", "arrays, strings, hashing and two pointers", ["easy", "medium"], "Two problems. Explain your approach, code it, then defend your choices."),
      dsa("r3", "Round 3: Dynamic Programming", "dynamic programming (1D and 2D DP, subsequences, knapsack style problems)", ["medium", "hard"], "Two DP problems, medium then hard."),
      behavioral("r4", "Round 4: Leadership Principles", "Amazon Leadership Principles such as ownership, customer obsession, bias for action and dive deep. Ask for real examples answered in STAR format.", "Behavioral questions answered with real examples."),
    ],
  },
  google: {
    name: "Google",
    tagline: "Problem solving, graphs and trees, DP and greedy, then Googleyness",
    rounds: [
      dsa("r1", "Round 1: Problem Solving", "arrays, strings and hashing", ["medium", "medium"], "Two medium problems. Explain your thinking out loud."),
      dsa("r2", "Round 2: Graphs and Trees", "graphs and trees (BFS, DFS, shortest paths, tree traversal)", ["medium", "hard"], "Two problems on graphs and trees."),
      dsa("r3", "Round 3: DP and Greedy", "dynamic programming and greedy algorithms", ["medium", "hard"], "Two problems, medium then hard."),
      behavioral("r4", "Round 4: Googleyness", "collaboration, handling ambiguity, learning from failure and intellectual humility", "Behavioral questions about how you work with others."),
    ],
  },
  microsoft: {
    name: "Microsoft",
    tagline: "Aptitude, basic DSA, trees and recursion, then culture fit",
    rounds: [
      aptitude("r1", "Round 1: Online Test (Aptitude)"),
      dsa("r2", "Round 2: Basic DSA", "arrays, strings and linked lists", ["easy", "medium"], "Two problems. Explain your approach and code it."),
      dsa("r3", "Round 3: Trees and Recursion", "trees, binary search trees and recursion", ["medium", "medium"], "Two medium problems on trees and recursion."),
      behavioral("r4", "Round 4: Culture and Growth Mindset", "growth mindset, teamwork, customer focus and learning from mistakes", "Behavioral questions about how you learn and work."),
    ],
  },
  services: {
    name: "TCS / Infosys / Wipro",
    tagline: "Aptitude, basic coding, technical interview and HR",
    rounds: [
      aptitude("r1", "Round 1: Aptitude Test"),
      dsa("r2", "Round 2: Basic Coding", "basic programming: arrays, strings, loops and simple number problems", ["easy", "easy"], "Two easy coding problems."),
      {
        key: "r3",
        title: "Round 3: Technical Interview",
        type: "interview",
        mode: "Technical",
        focus: "core computer science basics (OOP, DBMS and SQL, operating systems, networks) and the candidate's projects",
        description: "Five technical questions on CS fundamentals and your projects.",
      },
      behavioral("r4", "Round 4: HR Interview", "introduction, strengths and weaknesses, teamwork, relocation and career goals", "Common HR questions."),
    ],
  },
};

export const getCompany = (key) => COMPANIES[key] || null;
export const getRoundConfig = (companyKey, roundKey) =>
  COMPANIES[companyKey]?.rounds.find((r) => r.key === roundKey) || null;
