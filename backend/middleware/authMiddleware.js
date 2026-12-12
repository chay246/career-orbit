
const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Please login first.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Apne existing login token ke payload ke according
    // in fields mein se user ID milni chahiye.
    const userId =
      decoded.id || decoded.userId || decoded._id;

    if (!userId) {
      return res.status(401).json({
        message: "Invalid login token. Please login again.",
      });
    }

    req.user = { id: String(userId) };
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Session expired. Please login again.",
    });
  }
}

module.exports = authMiddleware;
