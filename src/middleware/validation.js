// Comprehensive Request validation and string sanitization helpers

function sanitizeString(str) {
  if (typeof str !== 'string') return '';
  return str.trim();
}

function validateRegister(req, res, next) {
  const { name, role, phone, password, village, email } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    return res.status(400).json({ success: false, error: 'Name is required (2-100 characters).' });
  }

  if (!role || typeof role !== 'string' || !['FARMER', 'WORKER'].includes(role.toUpperCase())) {
    return res.status(400).json({ success: false, error: 'Role must be either FARMER or WORKER.' });
  }

  const cleanPhone = sanitizeString(phone);
  if (!cleanPhone || !/^\d{10}$/.test(cleanPhone)) {
    return res.status(400).json({ success: false, error: 'Valid 10-digit phone number is required.' });
  }

  if (!password || typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return res.status(400).json({ success: false, error: 'Password must be between 6 and 128 characters.' });
  }

  req.body.name = sanitizeString(name);
  req.body.role = role.toUpperCase();
  req.body.phone = cleanPhone;
  req.body.village = sanitizeString(village || 'Kankipadu');
  req.body.email = sanitizeString(email || '').toLowerCase();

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

  if (!crop || typeof crop !== 'string' || !crop.trim()) {
    return res.status(400).json({ success: false, error: 'Crop type is required.' });
  }

  if (!workType || typeof workType !== 'string' || !workType.trim()) {
    return res.status(400).json({ success: false, error: 'Work type is required.' });
  }

  if (!date || typeof date !== 'string' || !date.trim()) {
    return res.status(400).json({ success: false, error: 'Job date is required.' });
  }

  const numWorkers = parseInt(workersRequired, 10);
  if (isNaN(numWorkers) || numWorkers <= 0 || numWorkers > 500) {
    return res.status(400).json({ success: false, error: 'Number of workers required must be between 1 and 500.' });
  }

  const wageAmount = parseFloat(wage);
  if (isNaN(wageAmount) || wageAmount <= 0 || wageAmount > 50000) {
    return res.status(400).json({ success: false, error: 'Wage per worker/day must be a positive number up to 50,000.' });
  }

  if (!village || typeof village !== 'string' || !village.trim()) {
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

function validateJobUpdate(req, res, next) {
  const { workersRequired, wage, status } = req.body;

  if (workersRequired !== undefined) {
    const num = parseInt(workersRequired, 10);
    if (isNaN(num) || num <= 0 || num > 500) {
      return res.status(400).json({ success: false, error: 'Number of workers required must be between 1 and 500.' });
    }
    req.body.workersRequired = num;
  }

  if (wage !== undefined) {
    const amount = parseFloat(wage);
    if (isNaN(amount) || amount <= 0 || amount > 50000) {
      return res.status(400).json({ success: false, error: 'Wage per worker/day must be a positive number up to 50,000.' });
    }
    req.body.wage = amount;
  }

  if (status !== undefined) {
    const validStatuses = ['OPEN', 'FULL', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
    if (!validStatuses.includes(status.toUpperCase())) {
      return res.status(400).json({ success: false, error: 'Invalid job status value.' });
    }
    req.body.status = status.toUpperCase();
  }

  next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validateJobCreate,
  validateJobUpdate,
  sanitizeString
};
