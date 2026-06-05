const express = require('express');
const router = express.Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

// GET /api/users/auth — 인증된 사용자 정보 조회
router.get('/auth', auth, (req, res) => {
  res.status(200).json({
    success: true,
    isAuth: true,
    _id: req.user._id,
    isAdmin: req.user.role !== 0,
    email: req.user.email,
    name: req.user.name,
    lastname: req.user.lastname,
    role: req.user.role,
    image: req.user.image,
  });
});

// POST /api/users/register — 회원가입
router.post('/register', async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/users/login — 로그인
router.post('/login', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.status(400).json({ success: false, message: '이메일을 확인해주세요.' });
    }

    const isMatch = await user.comparePassword(req.body.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: '비밀번호를 확인해주세요.' });
    }

    const { token, tokenExp } = await user.generateToken();

    res
      .cookie('w_auth', token, { httpOnly: true })
      .cookie('w_authExp', String(tokenExp))
      .status(200)
      .json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/users/logout — 로그아웃
router.get('/logout', auth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { token: '', tokenExp: '' });
    res
      .clearCookie('w_auth')
      .clearCookie('w_authExp')
      .status(200)
      .json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;
