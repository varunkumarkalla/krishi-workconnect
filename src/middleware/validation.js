// Simple request body validation and string sanitization helpers

function sanitizeString(str) {
  if (typeof str !== 'string') return '';
  return str.trim();
}

function validateRegister(req, res, next) {
  const { name, role, phone, password } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ success: false, error: 'Name is required (minimum 2 characters).' });
  }

  if (!role || !['FARMER', 'WORKER'].includes(role.toUpperCase())) {
    return res.status(400).json({ success: false, error: 'Role must be either FARMER or WORKER.' });
  }

  if (!phone || typeof phone !== 'string' || phone.trim().length < 10) {
    return res.status(400).json({ success: false, error: 'Valid 10-digit phone number is required.' });
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ success: false, error: 'Password is required (minimum 6 characters).' });
  }

  req.body.name = sanitizeString(name);
  req.body.role = role.toUpperCase();
  req.body.phone = sanitizeString(phone);
  req.body.village = sanitizeString(req.body.village || 'Kankipadu');
  req.body.email = sanitizeString(req.body.email || '');

  next();
}

function validateLogin(req, res, next) {
  const { identifier, password } = req.body;

  if (!identifier || typeof identifier !== 'string' || !identifier.trim()) {
    return res.status(400).json({ success: false, error: 'Phone number or email is required.' });
  }

  if (!password || typeof password !== 'string') {
    return res.status(400).json({ success: false, error: 'Password is required.' });
  }

  req.body.identifier = sanitizeString(identifier);
  next();
}

function validateJobCreate(req, res, next) {
  const { crop, workType, date, workersRequired, wage, village } = req.body;

  if (!crop || !crop.trim()) {
    return res.status(400).json({ success: false, error: 'Crop type is required.' });
  }

  if (!workType || !workType.trim()) {
    return res.status(400).json({ success: false, error: 'Work type is required (e.g., Harvesting, Weeding).' });
  }

  if (!date || !date.trim()) {
    return res.status(400).json({ success: false, error: 'Job date is required.' });
  }

  const numWorkers = parseInt(workersRequired, 10);
  if (isNaN(numWorkers) || numWorkers <= 0) {
    return res.status(400).json({ success: false, error: 'Number of workers required must be a positive number.' });
  }

  const wageAmount = parseFloat(wage);
  if (isNaN(wageAmount) || wageAmount <= 0) {
    return res.status(400).json({ success: false, error: 'Wage per worker/day must be a positive number.' });
  }

  if (!village || !village.trim()) {
    return res.status(400).json({ success: false, error: 'Village is required.' });
  }

  req.body.crop = sanitizeString(crop);
  req.body.workType = sanitizeString(workType);
  req.body.date = sanitizeString(date);
  req.body.startTime = sanitizeString(req.body.startTime || '07:00 AM');
  req.body.workersRequired = numWorkers;
  req.body.wage = wageAmount;
  req.body.village = sanitizeString(village);
  req.body.fieldLocation = sanitizeString(req.body.fieldLocation || '');
  req.body.description = sanitizeString(req.body.description || '');

  next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validateJobCreate,
  sanitizeString
};
