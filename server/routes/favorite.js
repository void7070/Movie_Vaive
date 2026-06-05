const express = require('express');
const router = express.Router();
const Favorite = require('../models/Favorite');

// POST /api/favorite/favoriteNumber — 영화별 즐겨찾기 수 조회
router.post('/favoriteNumber', async (req, res) => {
  try {
    const count = await Favorite.countDocuments({ movieId: req.body.movieId });
    res.status(200).json({ success: true, favoriteNumber: count });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/favorite/favorited — 특정 사용자의 즐겨찾기 여부 확인
router.post('/favorited', async (req, res) => {
  try {
    const favorite = await Favorite.findOne({
      movieId: req.body.movieId,
      userFrom: req.body.userFrom,
    });
    res.status(200).json({ success: true, favorited: !!favorite });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/favorite/addToFavorite — 즐겨찾기 추가
router.post('/addToFavorite', async (req, res) => {
  try {
    const favorite = new Favorite(req.body);
    await favorite.save();
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/favorite/removeFromFavorite — 즐겨찾기 제거
router.post('/removeFromFavorite', async (req, res) => {
  try {
    await Favorite.findOneAndDelete({
      movieId: req.body.movieId,
      userFrom: req.body.userFrom,
    });
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/favorite/getFavoredMovie — 사용자의 즐겨찾기 목록 조회
router.post('/getFavoredMovie', async (req, res) => {
  try {
    const favorites = await Favorite.find({ userFrom: req.body.userFrom });
    res.status(200).json({ success: true, favorites });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;
