import express from 'express';
const router = express.Router();

// POST /api/voice-parse — parse a voice transcript into structured resource data
router.post('/', async (req, res) => {
  const { transcript } = req.body;
  if (!transcript) return res.status(400).json({ error: 'transcript required' });

  // Regex-based local parsing (always works, no API key needed)
  const local = parseLocally(transcript);

  // Try Claude for better parsing if key available
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const msg = await client.messages.create({
        model: 'claude-sonnet-4-5',
        max_tokens: 120,
        messages: [{
          role: 'user',
          content: `Extract water litres, electricity kilowatt hours, and waste/savings yes/no from this voice transcript.
Return JSON only (no explanation): {"water": number|null, "electricity": number|null, "waste": boolean|null, "savings": boolean|null}
Transcript: "${transcript}"`,
        }],
      });
      const text = msg.content[0].text;
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        return res.json({ ...parsed, source: 'claude' });
      }
    } catch (_) { /* fall through to local */ }
  }

  res.json({ ...local, source: 'local' });
});

function parseLocally(text) {
  const lower = text.toLowerCase();
  const result = { water: null, electricity: null, waste: null, savings: null };

  // Extract number near water/liter/litre/litres/पानी/தண்ணீர்
  const waterMatch = lower.match(/(?:water|liter|litre|liters|litres|पानी|தண்ணீர்|నీరు|पाणी)[^\d]*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)[^\d]*(?:liter|litre|liters|litres)/i);
  if (waterMatch) result.water = parseFloat(waterMatch[1] || waterMatch[2]);

  // Extract number near electricity/kwh/unit/kilowatt/बिजली
  const elecMatch = lower.match(/(?:electricity|kwh|kilowatt|unit|power|बिजली|மின்சாரம்|విద్యుత్|वीज)[^\d]*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)[^\d]*(?:kwh|kilowatt)/i);
  if (elecMatch) result.electricity = parseFloat(elecMatch[1] || elecMatch[2]);

  // Waste/savings yes detection
  if (/\b(yes|हाँ|ஆம்|అవును|हो)\b/i.test(lower)) {
    result.waste = true;
    result.savings = true;
  } else if (/\b(no|नहीं|இல்லை|కాదు|नाही)\b/i.test(lower)) {
    result.waste = false;
    result.savings = false;
  }

  return result;
}

export default router;
