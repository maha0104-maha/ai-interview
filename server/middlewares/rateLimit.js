// A small in-memory rate limiter for the endpoints that cost money or call an AI service.
// It protects your AI and voice credits from one user (or one bug) sending too many requests.
// It keeps its counts in this server's memory, which is fine for one server instance.

const buckets = new Map(); // "name:user" -> { times: number[], windowMs }

export const rateLimit = ({ name, max, windowMs = 10 * 60 * 1000 }) => (req, res, next) => {
  const id = req.userId || req.ip || "anonymous";
  const key = `${name}:${id}`;
  const now = Date.now();

  const bucket = buckets.get(key) || { times: [], windowMs };
  bucket.times = bucket.times.filter((t) => now - t < windowMs);

  if (bucket.times.length >= max) {
    const retrySeconds = Math.max(1, Math.ceil((bucket.times[0] + windowMs - now) / 1000));
    const wait = retrySeconds > 90 ? `${Math.ceil(retrySeconds / 60)} minutes` : `${retrySeconds} seconds`;
    res.set("Retry-After", String(retrySeconds));
    return res.status(429).json({ message: `You are doing that too often. Please wait about ${wait} and try again.` });
  }

  bucket.times.push(now);
  buckets.set(key, bucket);
  return next();
};

export const resetRateLimits = () => buckets.clear();

// forget users who have gone quiet, so memory does not grow forever
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (!bucket.times.some((t) => now - t < bucket.windowMs)) buckets.delete(key);
  }
}, 10 * 60 * 1000).unref();
