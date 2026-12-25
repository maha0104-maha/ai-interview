// Reads a user's PUBLIC GitHub profile and repositories. No login needed.
// Optional: set GITHUB_TOKEN in .env to raise GitHub's rate limit (60 requests/hour without it).

export const USERNAME_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

const CACHE_MS = 10 * 60 * 1000;
const cache = new Map();

const ghFetch = async (path) => {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "InterviewIQ" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const response = await fetch(`https://api.github.com${path}`, {
    headers,
    signal: AbortSignal.timeout(10000),
  });

  if (response.status === 404) {
    throw Object.assign(new Error("GitHub user not found."), { status: 404 });
  }
  if (response.status === 403 || response.status === 429) {
    throw Object.assign(new Error("GitHub is limiting requests right now. Please try again in a few minutes."), {
      status: 429,
    });
  }
  if (!response.ok) {
    throw Object.assign(new Error("Could not reach GitHub. Please try again."), { status: 502 });
  }
  return response.json();
};

export const fetchGithub = async (username) => {
  const key = username.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;

  const [user, repos] = await Promise.all([
    ghFetch(`/users/${encodeURIComponent(username)}`),
    ghFetch(`/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`),
  ]);

  const data = {
    username: user.login,
    profile: {
      name: user.name || user.login,
      bio: user.bio || "",
      avatar: user.avatar_url,
      url: user.html_url,
      followers: user.followers,
      publicRepos: user.public_repos,
    },
    // Own, active projects first: most starred, then most recently pushed
    repos: repos
      .filter((r) => !r.fork && !r.archived)
      .sort(
        (a, b) =>
          b.stargazers_count - a.stargazers_count || new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime()
      )
      .slice(0, 12)
      .map((r) => ({
        name: r.name,
        description: r.description || "",
        url: r.html_url,
        language: r.language || "",
        stars: r.stargazers_count,
        topics: r.topics || [],
        homepage: r.homepage || "",
        updatedAt: r.pushed_at,
      })),
  };

  cache.set(key, { at: Date.now(), data });
  return data;
};
