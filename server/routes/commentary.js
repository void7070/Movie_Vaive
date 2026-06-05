const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const textToSpeech = require('@google-cloud/text-to-speech');
const Commentary = require('../models/Commentary');
const auth = require('../middleware/auth');

const ttsClient = new textToSpeech.TextToSpeechClient();
const MEDIA_DIR = path.join(__dirname, '../../server/media');

// media 디렉토리 없으면 생성
if (!fs.existsSync(MEDIA_DIR)) {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

// GET /api/commentaries/:movieId — 영화 해설 조회
router.get('/:movieId', async (req, res) => {
  try {
    const commentary = await Commentary.findOne({ movieId: req.params.movieId });
    if (!commentary) {
      return res.status(200).json({ success: true, commentary: null });
    }
    res.status(200).json({ success: true, commentary });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/commentaries/:movieId — 해설 텍스트 저장 (관리자)
router.post('/:movieId', auth, async (req, res) => {
  try {
    if (req.user.role === 0) {
      return res.status(403).json({ success: false, message: '관리자만 접근할 수 있습니다.' });
    }
    const { script, movieTitle } = req.body;
    const commentary = await Commentary.findOneAndUpdate(
      { movieId: req.params.movieId },
      { script, movieTitle },
      { new: true, upsert: true }
    );
    res.status(200).json({ success: true, commentary });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/commentaries/:movieId/generate — Google TTS로 오디오 생성 (관리자)
router.post('/:movieId/generate', auth, async (req, res) => {
  try {
    if (req.user.role === 0) {
      return res.status(403).json({ success: false, message: '관리자만 접근할 수 있습니다.' });
    }

    const commentary = await Commentary.findOne({ movieId: req.params.movieId });
    if (!commentary || !commentary.script) {
      return res.status(400).json({ success: false, message: '먼저 해설 스크립트를 저장해주세요.' });
    }

    const [response] = await ttsClient.synthesizeSpeech({
      input: { text: commentary.script },
      voice: { languageCode: 'ko-KR', name: 'ko-KR-Chirp3-HD-Kore' },
      audioConfig: { audioEncoding: 'MP3' },
    });

    const fileName = `commentary-${req.params.movieId}.mp3`;
    const filePath = path.join(MEDIA_DIR, fileName);
    fs.writeFileSync(filePath, response.audioContent, 'binary');

    commentary.audioPath = fileName;
    await commentary.save();

    res.status(200).json({ success: true, audioPath: fileName });
  } catch (err) {
    console.error('TTS 오류:', err.message);
    res.status(500).json({ success: false, message: 'TTS 생성 중 오류가 발생했습니다.' });
  }
});

module.exports = router;
