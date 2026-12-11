const { verifyToken } = require("@clerk/backend");

async function identifyCustomer(req, res, next) {
  const authorization = req.get("authorization");
  if (!authorization) return next();

  const token = /^Bearer (\S+)$/.exec(authorization)?.[1];
  if (!token) return res.status(401).json({ message: "Sign in again to continue." });

  const secretKey = process.env.CLERK_SECRET_KEY;
  const jwtKey = process.env.CLERK_JWT_KEY?.replace(/\\n/g, "\n");
  if (!secretKey && !jwtKey) {
    return res.status(503).json({ message: "Customer sign-in is not configured." });
  }

  const frontend = process.env.FRONTEND_ORIGIN || "http://localhost:3000";
  try {
    const claims = await verifyToken(token, { secretKey, jwtKey, authorizedParties: [frontend] });
    if (!claims || claims.azp !== frontend || typeof claims.sub !== "string" ||
        !claims.sub.startsWith("user_") || typeof claims.sid !== "string" || claims.sts === "pending") {
      return res.status(401).json({ message: "Sign in again to continue." });
    }
    req.customerId = claims.sub;
    next();
  } catch {
    res.status(401).json({ message: "Sign in again to continue." });
  }
}

function requireCustomer(req, res, next) {
  if (!req.customerId) return res.status(401).json({ message: "Sign in to continue." });
  next();
}

module.exports = { identifyCustomer, requireCustomer };
