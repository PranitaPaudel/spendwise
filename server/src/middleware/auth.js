const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  // Token comes in header as: "Bearer <token>"
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token, access denied' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId; // attach userId to every request
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token invalid or expired' });
  }
};

module.exports = authMiddleware;