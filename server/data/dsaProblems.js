// A hand-picked bank of classic interview problems, grouped by pattern.
// These are well-known problem titles used for practice. The statements are written by AI on demand,
// and each problem links to a LeetCode search so you can also solve the original there.
//
// level: s = starter, c = core, a = advanced
// difficulty: e = easy, m = medium, h = hard

const P = {
  AH: "Arrays & Hashing",
  ST: "Strings",
  TP: "Two Pointers",
  SW: "Sliding Window",
  SK: "Stack",
  BS: "Binary Search",
  LL: "Linked List",
  TR: "Trees",
  HP: "Heap",
  GR: "Greedy",
  IV: "Intervals",
  BT: "Backtracking",
  GP: "Graphs",
  DP: "Dynamic Programming",
  TRI: "Tries",
  BIT: "Bit Manipulation",
  MATH: "Math",
  DES: "Design",
};

// The order patterns are taught in, easiest foundations first
export const PATTERN_ORDER = [
  P.AH, P.ST, P.TP, P.SW, P.SK, P.BS, P.LL, P.TR, P.HP, P.GR, P.IV, P.BT, P.GP, P.DP, P.TRI, P.BIT, P.MATH, P.DES,
];

const RAW = [
  // Arrays & Hashing
  [P.AH, "Two Sum", "e", "s"], [P.AH, "Contains Duplicate", "e", "s"], [P.AH, "Valid Anagram", "e", "s"],
  [P.AH, "Majority Element", "e", "s"], [P.AH, "Single Number", "e", "s"], [P.AH, "Missing Number", "e", "s"],
  [P.AH, "Move Zeroes", "e", "s"], [P.AH, "Best Time to Buy and Sell Stock", "e", "s"],
  [P.AH, "Maximum Subarray", "m", "c"], [P.AH, "Group Anagrams", "m", "c"], [P.AH, "Top K Frequent Elements", "m", "c"],
  [P.AH, "Product of Array Except Self", "m", "c"], [P.AH, "Valid Sudoku", "m", "c"], [P.AH, "Longest Consecutive Sequence", "m", "c"],
  [P.AH, "Subarray Sum Equals K", "m", "c"], [P.AH, "Rotate Array", "m", "c"], [P.AH, "Find the Duplicate Number", "m", "c"],
  [P.AH, "Set Matrix Zeroes", "m", "c"], [P.AH, "Spiral Matrix", "m", "c"], [P.AH, "Rotate Image", "m", "c"],
  [P.AH, "First Missing Positive", "h", "a"], [P.AH, "Next Permutation", "m", "a"], [P.AH, "Majority Element II", "m", "a"],
  [P.AH, "Subarrays with K Different Integers", "h", "a"],

  // Strings
  [P.ST, "Longest Common Prefix", "e", "s"], [P.ST, "Find the Index of the First Occurrence in a String", "e", "s"],
  [P.ST, "Roman to Integer", "e", "s"], [P.ST, "Isomorphic Strings", "e", "s"],
  [P.ST, "Reverse Words in a String", "m", "c"], [P.ST, "String to Integer (atoi)", "m", "c"], [P.ST, "Integer to Roman", "m", "c"],
  [P.ST, "Zigzag Conversion", "m", "c"], [P.ST, "Count and Say", "m", "c"], [P.ST, "Compare Version Numbers", "m", "c"],

  // Two Pointers
  [P.TP, "Valid Palindrome", "e", "s"], [P.TP, "Reverse String", "e", "s"], [P.TP, "Remove Duplicates from Sorted Array", "e", "s"],
  [P.TP, "Squares of a Sorted Array", "e", "s"], [P.TP, "Two Sum II - Input Array Is Sorted", "m", "s"],
  [P.TP, "Remove Element", "e", "s"], [P.TP, "Merge Sorted Array", "e", "s"],
  [P.TP, "Valid Palindrome II", "e", "c"], [P.TP, "3Sum", "m", "c"], [P.TP, "Container With Most Water", "m", "c"],
  [P.TP, "Sort Colors", "m", "c"], [P.TP, "3Sum Closest", "m", "c"], [P.TP, "4Sum", "m", "a"], [P.TP, "Trapping Rain Water", "h", "a"],

  // Sliding Window
  [P.SW, "Maximum Average Subarray I", "e", "s"], [P.SW, "Longest Substring Without Repeating Characters", "m", "c"],
  [P.SW, "Longest Repeating Character Replacement", "m", "c"], [P.SW, "Permutation in String", "m", "c"],
  [P.SW, "Find All Anagrams in a String", "m", "c"], [P.SW, "Minimum Size Subarray Sum", "m", "c"],
  [P.SW, "Fruit Into Baskets", "m", "c"], [P.SW, "Max Consecutive Ones III", "m", "c"],
  [P.SW, "Minimum Window Substring", "h", "a"], [P.SW, "Sliding Window Maximum", "h", "a"],
  [P.SW, "Substring with Concatenation of All Words", "h", "a"],

  // Stack
  [P.SK, "Valid Parentheses", "e", "s"], [P.SK, "Implement Queue using Stacks", "e", "s"], [P.SK, "Implement Stack using Queues", "e", "s"],
  [P.SK, "Next Greater Element I", "e", "s"], [P.SK, "Min Stack", "m", "c"], [P.SK, "Evaluate Reverse Polish Notation", "m", "c"],
  [P.SK, "Daily Temperatures", "m", "c"], [P.SK, "Generate Parentheses", "m", "c"], [P.SK, "Next Greater Element II", "m", "c"],
  [P.SK, "Asteroid Collision", "m", "c"], [P.SK, "Remove K Digits", "m", "a"], [P.SK, "Basic Calculator II", "m", "a"],
  [P.SK, "Car Fleet", "m", "a"], [P.SK, "Largest Rectangle in Histogram", "h", "a"],

  // Binary Search
  [P.BS, "Binary Search", "e", "s"], [P.BS, "Search Insert Position", "e", "s"], [P.BS, "First Bad Version", "e", "s"], [P.BS, "Sqrt(x)", "e", "s"],
  [P.BS, "Search in Rotated Sorted Array", "m", "c"], [P.BS, "Find Minimum in Rotated Sorted Array", "m", "c"],
  [P.BS, "Search a 2D Matrix", "m", "c"], [P.BS, "Koko Eating Bananas", "m", "c"],
  [P.BS, "Find First and Last Position of Element in Sorted Array", "m", "c"], [P.BS, "Find Peak Element", "m", "c"],
  [P.BS, "Capacity To Ship Packages Within D Days", "m", "a"], [P.BS, "Time Based Key-Value Store", "m", "a"],
  [P.BS, "Split Array Largest Sum", "h", "a"], [P.BS, "Median of Two Sorted Arrays", "h", "a"],

  // Linked List
  [P.LL, "Reverse Linked List", "e", "s"], [P.LL, "Merge Two Sorted Lists", "e", "s"], [P.LL, "Linked List Cycle", "e", "s"],
  [P.LL, "Middle of the Linked List", "e", "s"], [P.LL, "Remove Duplicates from Sorted List", "e", "s"], [P.LL, "Palindrome Linked List", "e", "s"],
  [P.LL, "Intersection of Two Linked Lists", "e", "c"], [P.LL, "Remove Nth Node From End of List", "m", "c"], [P.LL, "Reorder List", "m", "c"],
  [P.LL, "Add Two Numbers", "m", "c"], [P.LL, "Odd Even Linked List", "m", "c"], [P.LL, "Linked List Cycle II", "m", "c"],
  [P.LL, "Sort List", "m", "a"], [P.LL, "Copy List with Random Pointer", "m", "a"], [P.LL, "Merge k Sorted Lists", "h", "a"],
  [P.LL, "Reverse Nodes in k-Group", "h", "a"],

  // Trees
  [P.TR, "Maximum Depth of Binary Tree", "e", "s"], [P.TR, "Invert Binary Tree", "e", "s"], [P.TR, "Same Tree", "e", "s"],
  [P.TR, "Symmetric Tree", "e", "s"], [P.TR, "Path Sum", "e", "s"],
  [P.TR, "Subtree of Another Tree", "e", "c"], [P.TR, "Diameter of Binary Tree", "e", "c"], [P.TR, "Balanced Binary Tree", "e", "c"],
  [P.TR, "Binary Tree Level Order Traversal", "m", "c"], [P.TR, "Binary Tree Right Side View", "m", "c"],
  [P.TR, "Binary Tree Zigzag Level Order Traversal", "m", "c"], [P.TR, "Lowest Common Ancestor of a Binary Search Tree", "m", "c"],
  [P.TR, "Lowest Common Ancestor of a Binary Tree", "m", "c"], [P.TR, "Validate Binary Search Tree", "m", "c"],
  [P.TR, "Kth Smallest Element in a BST", "m", "c"], [P.TR, "Count Good Nodes in Binary Tree", "m", "c"],
  [P.TR, "Construct Binary Tree from Preorder and Inorder Traversal", "m", "a"], [P.TR, "Flatten Binary Tree to Linked List", "m", "a"],
  [P.TR, "Binary Tree Maximum Path Sum", "h", "a"], [P.TR, "Serialize and Deserialize Binary Tree", "h", "a"],

  // Heap
  [P.HP, "Last Stone Weight", "e", "s"], [P.HP, "Kth Largest Element in a Stream", "e", "s"],
  [P.HP, "Kth Largest Element in an Array", "m", "c"], [P.HP, "K Closest Points to Origin", "m", "c"],
  [P.HP, "Top K Frequent Words", "m", "c"], [P.HP, "Meeting Rooms II", "m", "c"],
  [P.HP, "Task Scheduler", "m", "a"], [P.HP, "Reorganize String", "m", "a"], [P.HP, "Find Median from Data Stream", "h", "a"],

  // Greedy
  [P.GR, "Assign Cookies", "e", "s"], [P.GR, "Lemonade Change", "e", "s"],
  [P.GR, "Best Time to Buy and Sell Stock II", "m", "c"], [P.GR, "Jump Game", "m", "c"], [P.GR, "Jump Game II", "m", "c"],
  [P.GR, "Gas Station", "m", "c"], [P.GR, "Partition Labels", "m", "c"],
  [P.GR, "Valid Parenthesis String", "m", "a"], [P.GR, "Hand of Straights", "m", "a"], [P.GR, "Candy", "h", "a"],

  // Intervals
  [P.IV, "Meeting Rooms", "e", "s"], [P.IV, "Merge Intervals", "m", "c"], [P.IV, "Insert Interval", "m", "c"],
  [P.IV, "Non-overlapping Intervals", "m", "c"], [P.IV, "Minimum Number of Arrows to Burst Balloons", "m", "a"],
  [P.IV, "Interval List Intersections", "m", "a"],

  // Backtracking
  [P.BT, "Subsets", "m", "c"], [P.BT, "Subsets II", "m", "c"], [P.BT, "Permutations", "m", "c"], [P.BT, "Combination Sum", "m", "c"],
  [P.BT, "Combination Sum II", "m", "c"], [P.BT, "Letter Combinations of a Phone Number", "m", "c"], [P.BT, "Word Search", "m", "c"],
  [P.BT, "Palindrome Partitioning", "m", "a"], [P.BT, "N-Queens", "h", "a"], [P.BT, "Sudoku Solver", "h", "a"],

  // Graphs
  [P.GP, "Find if Path Exists in Graph", "e", "s"], [P.GP, "Flood Fill", "e", "s"], [P.GP, "Find the Town Judge", "e", "s"],
  [P.GP, "Number of Islands", "m", "c"], [P.GP, "Max Area of Island", "m", "c"], [P.GP, "Clone Graph", "m", "c"],
  [P.GP, "Surrounded Regions", "m", "c"], [P.GP, "Rotting Oranges", "m", "c"], [P.GP, "Course Schedule", "m", "c"],
  [P.GP, "Course Schedule II", "m", "c"], [P.GP, "Walls and Gates", "m", "c"],
  [P.GP, "Number of Connected Components in an Undirected Graph", "m", "c"], [P.GP, "Graph Valid Tree", "m", "c"],
  [P.GP, "Shortest Path in Binary Matrix", "m", "c"],
  [P.GP, "Pacific Atlantic Water Flow", "m", "a"], [P.GP, "Redundant Connection", "m", "a"], [P.GP, "Is Graph Bipartite?", "m", "a"],
  [P.GP, "Network Delay Time", "m", "a"], [P.GP, "Cheapest Flights Within K Stops", "m", "a"], [P.GP, "Min Cost to Connect All Points", "m", "a"],
  [P.GP, "Word Ladder", "h", "a"], [P.GP, "Alien Dictionary", "h", "a"],

  // Dynamic Programming
  [P.DP, "Fibonacci Number", "e", "s"], [P.DP, "Climbing Stairs", "e", "s"], [P.DP, "Min Cost Climbing Stairs", "e", "s"],
  [P.DP, "House Robber", "m", "c"], [P.DP, "House Robber II", "m", "c"], [P.DP, "Longest Palindromic Substring", "m", "c"],
  [P.DP, "Palindromic Substrings", "m", "c"], [P.DP, "Decode Ways", "m", "c"], [P.DP, "Coin Change", "m", "c"],
  [P.DP, "Maximum Product Subarray", "m", "c"], [P.DP, "Word Break", "m", "c"], [P.DP, "Longest Increasing Subsequence", "m", "c"],
  [P.DP, "Partition Equal Subset Sum", "m", "c"], [P.DP, "Unique Paths", "m", "c"], [P.DP, "Minimum Path Sum", "m", "c"],
  [P.DP, "Triangle", "m", "c"], [P.DP, "Longest Common Subsequence", "m", "c"],
  [P.DP, "Best Time to Buy and Sell Stock with Cooldown", "m", "a"], [P.DP, "Coin Change II", "m", "a"], [P.DP, "Target Sum", "m", "a"],
  [P.DP, "Interleaving String", "m", "a"], [P.DP, "Edit Distance", "h", "a"], [P.DP, "Burst Balloons", "h", "a"],
  [P.DP, "Longest Valid Parentheses", "h", "a"], [P.DP, "Regular Expression Matching", "h", "a"],

  // Tries
  [P.TRI, "Implement Trie (Prefix Tree)", "m", "c"], [P.TRI, "Design Add and Search Words Data Structure", "m", "a"],
  [P.TRI, "Replace Words", "m", "a"], [P.TRI, "Word Search II", "h", "a"],

  // Bit Manipulation
  [P.BIT, "Number of 1 Bits", "e", "s"], [P.BIT, "Counting Bits", "e", "s"], [P.BIT, "Power of Two", "e", "s"],
  [P.BIT, "Reverse Bits", "e", "c"], [P.BIT, "Sum of Two Integers", "m", "c"],

  // Math
  [P.MATH, "Plus One", "e", "s"], [P.MATH, "Happy Number", "e", "s"], [P.MATH, "Count Primes", "m", "c"],
  [P.MATH, "Pow(x, n)", "m", "c"], [P.MATH, "Reverse Integer", "m", "c"], [P.MATH, "Multiply Strings", "m", "a"],

  // Design
  [P.DES, "LRU Cache", "m", "a"], [P.DES, "Insert Delete GetRandom O(1)", "m", "a"], [P.DES, "Design Twitter", "m", "a"],
];

const DIFFICULTY = { e: "easy", m: "medium", h: "hard" };
const LEVEL = { s: "starter", c: "core", a: "advanced" };

const slug = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const PROBLEMS = RAW.map(([pattern, title, d, l]) => ({
  id: slug(title),
  title,
  pattern,
  difficulty: DIFFICULTY[d],
  level: LEVEL[l],
}));

export const PROBLEM_BY_ID = new Map(PROBLEMS.map((p) => [p.id, p]));

// Sheets are filters over the bank: each one includes the levels before it
export const SHEETS = [
  {
    id: "starter",
    name: "Starter",
    description: "Easy foundations. The best place to begin if DSA is new to you.",
    levels: ["starter"],
  },
  {
    id: "core",
    name: "Core",
    description: "The problems that appear again and again in interviews, from easy to medium.",
    levels: ["starter", "core"],
  },
  {
    id: "master",
    name: "Master",
    description: "The complete bank, including the harder problems for top companies.",
    levels: ["starter", "core", "advanced"],
  },
];

const DIFFICULTY_RANK = { easy: 0, medium: 1, hard: 2 };

export const getSheet = (id) => SHEETS.find((s) => s.id === id) || null;

// Problems for a sheet (optionally only some patterns), in the order they should be studied:
// pattern by pattern, easiest first inside each pattern
export const buildOrder = (sheetId, patterns = []) => {
  const sheet = getSheet(sheetId);
  if (!sheet) return [];
  const wanted = new Set(patterns);

  return PROBLEMS.map((p, index) => ({ p, index }))
    .filter(({ p }) => sheet.levels.includes(p.level) && (wanted.size === 0 || wanted.has(p.pattern)))
    .sort(
      (a, b) =>
        PATTERN_ORDER.indexOf(a.p.pattern) - PATTERN_ORDER.indexOf(b.p.pattern) ||
        DIFFICULTY_RANK[a.p.difficulty] - DIFFICULTY_RANK[b.p.difficulty] ||
        a.index - b.index
    )
    .map(({ p }) => p.id);
};

export const patternCounts = (sheetId) => {
  const counts = new Map();
  buildOrder(sheetId).forEach((id) => {
    const pattern = PROBLEM_BY_ID.get(id).pattern;
    counts.set(pattern, (counts.get(pattern) || 0) + 1);
  });
  return PATTERN_ORDER.filter((name) => counts.has(name)).map((name) => ({ name, count: counts.get(name) }));
};

export const leetcodeSearchUrl = (title) => `https://leetcode.com/problemset/?search=${encodeURIComponent(title)}`;
