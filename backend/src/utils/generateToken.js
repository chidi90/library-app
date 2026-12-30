const jwt = require('jsonwebtoken');

// generateToken: makes a JWT (JSON Web Token) for one user.
// Think of a JWT as a signed ID card. The server writes the user's id and
// role on it and signs it with JWT_SECRET. Later, the user shows this card
// on every request. The server checks the signature to trust the card.
function generateToken(user) {
  // The information written on the card. Keep it small and not secret.
  const payload = {
    id: user._id, // The user's database id.
    role: user.role, // 'member' or 'admin'.
  };

  // jwt.sign(payload, secret, options) builds and signs the token.
  // JWT_SECRET is the private stamp. JWT_EXPIRES_IN (for example 7d) makes
  // the card expire after 7 days, so a stolen card does not work forever.
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

module.exports = generateToken;
