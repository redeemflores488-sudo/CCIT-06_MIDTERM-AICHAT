const { generateResponse } = require('../services/chatService');

const handleChat = async (req, res) => {
  try {
    const { message, image } = req.body;

    const hasText = message && message.trim() !== '';
    const hasImage = image && image.trim() !== '';

    if (!hasText && !hasImage) {
      return res.status(400).json({ error: 'Message content is required.' });
    }

    const reply = await generateResponse(hasText ? message : '', image);
    res.json({ reply });
  } catch (error) {
    console.error('Error handling chat request:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

module.exports = { handleChat };