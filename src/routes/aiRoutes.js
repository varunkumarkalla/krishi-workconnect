const express = require('express');
const { extractJobFromText } = require('../services/aiService');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/ai/create-job - Extract structured job data from Telugu/English natural language
router.post('/create-job', authenticate, requireRole('FARMER'), async (req, res, next) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 5 || prompt.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a clear description in Telugu or English (5 to 2000 characters).'
      });
    }

    const extractedJob = await extractJobFromText(prompt.trim(), req.user.village);

    res.json({
      success: true,
      message: 'AI successfully extracted job parameters. Please review and edit before publishing.',
      extractedJob
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
