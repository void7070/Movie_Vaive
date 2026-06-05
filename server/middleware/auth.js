const User = require('../models/User');

const auth = async (req, res, next) => {
  const token = req.cookies.w_auth;

  if (!token) {
    return res.status(401).json({ success: false, message: '인증 토큰이 없습니다.' });
  }

  const user = await User.findByToken(token);
  if (!user) {
    return res.status(401).json({ success: false, message: '유효하지 않은 토큰입니다.' });
  }

  req.user = user;
  req.token = token;
  next();
};

module.exports = auth;
