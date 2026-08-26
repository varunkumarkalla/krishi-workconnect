// AI Service for extracting agricultural job parameters from Telugu and English natural language prompts

// Helper to compute dynamic relative dates (e.g., 'tomorrow', 'రేపు', 'day after tomorrow', 'ఎల్లుండి')
function resolveDateFromText(text) {
  const lower = text.toLowerCase();
  const today = new Date();
  
  if (lower.includes('day after tomorrow') || text.includes('ఎల్లుండి') || text.includes('మరుసటి రోజు')) {
    const d = new Date(today);
    d.setDate(today.getDate() + 2);
    return d.toISOString().split('T')[0];
  }
  
  if (lower.includes('tomorrow') || text.includes('రేపు') || text.includes('రేపటి')) {
    const d = new Date(today);
    d.setDate(today.getDate() + 1);
    return d.toISOString().split('T')[0];
  }

  if (lower.includes('today') || text.includes('ఈ రోజు') || text.includes('నేడు')) {
    return today.toISOString().split('T')[0];
  }

  // Check for explicit YYYY-MM-DD or DD/MM/YYYY
  const dateMatch = text.match(/(\d{4}-\d{2}-\d{2})|(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/);
  if (dateMatch) {
    return dateMatch[0];
  }

  // Default to tomorrow for farm jobs
  const defaultDate = new Date(today);
  defaultDate.setDate(today.getDate() + 1);
  return defaultDate.toISOString().split('T')[0];
}

// Multilingual NLP Fallback Parser for Telugu and English
function parseAgriculturalPromptFallback(prompt) {
  const p = prompt.trim();
  const lower = p.toLowerCase();

  // 1. Crop Detection
  let crop = 'Paddy (వరి)';
  if (p.includes('వరి') || lower.includes('paddy') || lower.includes('rice')) {
    crop = 'Paddy (వరి)';
  } else if (p.includes('ప్రత్తి') || p.includes('పత్తి') || lower.includes('cotton')) {
    crop = 'Cotton (ప్రత్తి)';
  } else if (p.includes('మిర్చి') || lower.includes('chilli') || lower.includes('mirchi')) {
    crop = 'Chilli (మిర్చి)';
  } else if (p.includes('మామిడి') || lower.includes('mango')) {
    crop = 'Mango (మామిడి)';
  } else if (p.includes('చెరకు') || lower.includes('sugarcane')) {
    crop = 'Sugarcane (చెరకు)';
  } else if (p.includes('మొక్కజొన్న') || lower.includes('maize') || lower.includes('corn')) {
    crop = 'Maize (మొక్కజొన్న)';
  } else if (p.includes('వేరుశనగ') || lower.includes('groundnut') || lower.includes('peanut')) {
    crop = 'Groundnut (వేరుశనగ)';
  } else if (p.includes('పసుపు') || lower.includes('turmeric')) {
    crop = 'Turmeric (పసుపు)';
  } else if (p.includes('పొగాకు') || lower.includes('tobacco')) {
    crop = 'Tobacco (పొగాకు)';
  }

  // 2. Work Type Detection
  let workType = 'Harvesting (కోత)';
  if (p.includes('కోత') || lower.includes('harvest') || lower.includes('cutting') || p.includes('కోయడానికి')) {
    workType = 'Harvesting (కోత)';
  } else if (p.includes('తీత') || p.includes('ఏరడం') || lower.includes('picking') || lower.includes('plucking')) {
    workType = 'Picking (తీత)';
  } else if (p.includes('నాట్లు') || lower.includes('transplant') || lower.includes('planting')) {
    workType = 'Transplanting (నాట్లు)';
  } else if (p.includes('కలుపు') || lower.includes('weed') || lower.includes('weeding')) {
    workType = 'Weeding (కలుపు తీత)';
  } else if (p.includes('మందులు') || p.includes('స్ప్రే') || lower.includes('spray') || lower.includes('pesticide')) {
    workType = 'Spraying (మందుల పిచికారీ)';
  } else if (p.includes('దుక్కి') || p.includes('దున్నడం') || lower.includes('plough') || lower.includes('tilling')) {
    workType = 'Ploughing (దుక్కి దున్నడం)';
  } else if (p.includes('గ్రేడింగ్') || lower.includes('sorting') || lower.includes('grading')) {
    workType = 'Sorting & Grading (గ్రేడింగ్)';
  }

  // 3. Workers Required Detection
  let workersRequired = 5;
  const workersMatch = p.match(/(\d+)\s*(?:మంది|workers|people|labourers|labors|persons|members| labourers| men| women)/i) ||
                       p.match(/(\d+)\s*(?:కావాలి|need|require|required)/i) ||
                       p.match(/(?:need|require|కావాలి)\s*(\d+)/i);
  if (workersMatch && workersMatch[1]) {
    workersRequired = parseInt(workersMatch[1], 10);
  }

  // 4. Wage Detection
  let wage = 600;
  const wageMatch = p.match(/(?:రూ|రూపాయలు|rs\.?|inr|wage|pay|₹)\s*[:=]?\s*(\d+)/i) ||
                    p.match(/(\d+)\s*(?:రూ|రూపాయలు|rs\.?|rupees|inr|per day|రోజుకు)/i);
  if (wageMatch && wageMatch[1]) {
    wage = parseFloat(wageMatch[1]);
  }

  // 5. Start Time Detection
  let startTime = '07:00 AM';
  const explicitHourMatch = p.match(/(\d{1,2})\s*(?:గంటలకు|o'clock)/i) ||
                            p.match(/(\d{1,2})(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)/i);
  if (explicitHourMatch && explicitHourMatch[1]) {
    const hour = parseInt(explicitHourMatch[1], 10);
    const isPm = p.toLowerCase().includes('pm') || p.toLowerCase().includes('p.m.') || p.includes('సాయంత్రం');
    const displayHour = hour < 10 ? '0' + hour : hour;
    startTime = `${displayHour}:00 ${isPm ? 'PM' : 'AM'}`;
  } else if (p.includes('ఉదయం') || lower.includes('morning')) {
    startTime = '07:00 AM';
  } else if (p.includes('సాయంత్రం') || lower.includes('evening')) {
    startTime = '03:00 PM';
  }

  // 6. Location / Village / Field Detection
  let village = 'Kankipadu';
  let fieldLocation = '';
  
  if (p.includes('గొల్లపూడి') || lower.includes('gollapudi')) {
    village = 'Gollapudi';
  } else if (p.includes('కంకిపాడు') || lower.includes('kankipadu')) {
    village = 'Kankipadu';
  } else if (p.includes('గుడివాడ') || lower.includes('gudivada')) {
    village = 'Gudivada';
  } else if (p.includes('నూజివీడు') || lower.includes('nuzvid')) {
    village = 'Nuzvid';
  } else if (p.includes('తాడేపల్లి') || lower.includes('tadepalli')) {
    village = 'Tadepalli';
  }

  // Extract landmarks like "రామాలయం దగ్గర పొలం" or "near the temple" or "Bypass Road"
  const sentences = p.split(/[.,;\n]/);
  for (const sentence of sentences) {
    const s = sentence.trim();
    if (s.includes('రామాలయం') || s.includes('గుడి') || s.includes('స్కూల్') || s.includes('రోడ్డు') || 
        s.includes('దగ్గర') || s.includes('వద్ద') || s.includes('పొలం') || 
        s.toLowerCase().includes('temple') || s.toLowerCase().includes('near') || s.toLowerCase().includes('school') || s.toLowerCase().includes('road')) {
      fieldLocation = s;
      break;
    }
  }

  if (!fieldLocation) {
    fieldLocation = `Field in ${village}`;
  }

  // 7. Date Resolution
  const date = resolveDateFromText(p);

  return {
    crop,
    workType,
    date,
    startTime,
    workersRequired,
    wage,
    village,
    fieldLocation,
    description: p,
    extractedBy: 'NLP_FALLBACK_ENGINE'
  };
}

// Call Google Gemini API if key is present, otherwise gracefully use fallback parser
async function extractJobFromText(prompt, userVillage = 'Kankipadu') {
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    throw new Error('Please provide an audio transcript or text description in Telugu or English.');
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.trim() === '') {
    // Graceful fallback when no Gemini key is provided
    return parseAgriculturalPromptFallback(prompt);
  }

  try {
    // Call Google Gemini REST API using native fetch
    const systemInstruction = `You are Krishi WorkConnect AI, an intelligent agricultural assistant in Andhra Pradesh and Telangana, India.
Extract structured job parameters from the user's Telugu or English prompt for village farm employment.
Always return a valid JSON object strictly matching this schema:
{
  "crop": "string (e.g. Paddy (వరి), Cotton (ప్రత్తి), Chilli (మిర్చి), etc.)",
  "workType": "string (e.g. Harvesting (కోత), Picking (తీత), Transplanting (నాట్లు), Weeding (కలుపు), etc.)",
  "date": "YYYY-MM-DD (format relative to today's date if 'tomorrow', 'రేపు', etc.)",
  "startTime": "string (e.g. '07:00 AM', '06:30 AM')",
  "workersRequired": number (integer, default 5),
  "wage": number (wage per day in INR, default 600),
  "village": "string (name of village, default '${userVillage}')",
  "fieldLocation": "string (landmark or field description)",
  "description": "string (summary of work and perks like tea/meals)"
}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `${systemInstruction}\n\nToday's Date: ${new Date().toISOString().split('T')[0]}\nFarmer prompt: "${prompt}"`
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2
        }
      })
    });

    if (!response.ok) {
      console.warn(`[Gemini API] HTTP ${response.status}: Falling back to local NLP engine.`);
      return parseAgriculturalPromptFallback(prompt);
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!candidateText) {
      return parseAgriculturalPromptFallback(prompt);
    }

    const parsed = JSON.parse(candidateText);
    return {
      crop: parsed.crop || 'Paddy (వరి)',
      workType: parsed.workType || 'Harvesting (కోత)',
      date: parsed.date || resolveDateFromText(prompt),
      startTime: parsed.startTime || '07:00 AM',
      workersRequired: parseInt(parsed.workersRequired, 10) || 5,
      wage: parseFloat(parsed.wage) || 600,
      village: parsed.village || userVillage,
      fieldLocation: parsed.fieldLocation || '',
      description: parsed.description || prompt,
      extractedBy: 'GEMINI_1.5_FLASH'
    };
  } catch (err) {
    console.warn('[Gemini API Error] Falling back to local NLP engine:', err.message);
    return parseAgriculturalPromptFallback(prompt);
  }
}

module.exports = {
  extractJobFromText,
  parseAgriculturalPromptFallback
};
