export const createIpRateLimit = ({ limit = 5, windowMs = 15 * 60 * 1000 } = {}) => {
  const requestsByIp = new Map();

  return (req, res, next) => {
    const now = Date.now();
    for (const [ip, entry] of requestsByIp) {
      if (entry.resetAt <= now) requestsByIp.delete(ip);
    }

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const current = requestsByIp.get(ip);
    if (current && current.resetAt > now && current.count >= limit) {
      res.set('Retry-After', String(Math.ceil((current.resetAt - now) / 1000)));
      return res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
      });
    }

    requestsByIp.set(
      ip,
      current && current.resetAt > now
        ? { count: current.count + 1, resetAt: current.resetAt }
        : { count: 1, resetAt: now + windowMs }
    );
    return next();
  };
};
