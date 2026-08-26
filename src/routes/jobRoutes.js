const express = require('express');
const Storage = require('../db/storage');
const { authenticate, requireRole } = require('../middleware/auth');
const { validateJobCreate, validateJobUpdate, sanitizeString } = require('../middleware/validation');

const router = express.Router();

// GET /api/jobs - List available jobs (Public or Worker)
// Supports query filters: village, crop, workType, status, search
router.get('/', (req, res, next) => {
  try {
    const { village, crop, workType, status, search } = req.query;
    let jobs = Storage.getJobs();

    // Default to OPEN, FULL or IN_PROGRESS jobs if no explicit status filter
    if (status) {
      jobs = jobs.filter((j) => j.status.toUpperCase() === status.toUpperCase());
    } else {
      jobs = jobs.filter((j) => ['OPEN', 'FULL', 'IN_PROGRESS'].includes(j.status));
    }

    if (village && village.toLowerCase() !== 'all') {
      jobs = jobs.filter((j) => j.village.toLowerCase() === village.toLowerCase());
    }

    if (crop) {
      jobs = jobs.filter((j) => j.crop.toLowerCase().includes(crop.toLowerCase()));
    }

    if (workType) {
      jobs = jobs.filter((j) => j.workType.toLowerCase().includes(workType.toLowerCase()));
    }

    if (search) {
      const q = search.toLowerCase();
      jobs = jobs.filter(
        (j) =>
          j.crop.toLowerCase().includes(q) ||
          j.workType.toLowerCase().includes(q) ||
          j.village.toLowerCase().includes(q) ||
          (j.description && j.description.toLowerCase().includes(q))
      );
    }

    // Sort latest created first
    jobs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      count: jobs.length,
      jobs
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/jobs/mine - Get all jobs created by the authenticated farmer
router.get('/mine', authenticate, requireRole('FARMER'), (req, res, next) => {
  try {
    const farmerId = req.user.id;
    const allJobs = Storage.getJobs().filter((j) => j.farmerId === farmerId);

    // Enrich each job with applicants, attendance, and payments
    const enrichedJobs = allJobs.map((job) => {
      const applications = Storage.getApplicationsByJob(job.id);
      const attendance = Storage.getAttendanceByJob(job.id);
      const payments = Storage.getPaymentsByJob(job.id);
      return {
        ...job,
        applications,
        attendance,
        payments
      };
    });

    enrichedJobs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      count: enrichedJobs.length,
      jobs: enrichedJobs
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs - Create a new job (Farmer only)
router.post('/', authenticate, requireRole('FARMER'), validateJobCreate, (req, res, next) => {
  try {
    const { crop, workType, date, startTime, workersRequired, wage, village, fieldLocation, description } = req.body;

    const newJob = Storage.createJob({
      farmerId: req.user.id,
      farmerName: req.user.name,
      farmerPhone: req.user.phone,
      crop,
      workType,
      date,
      startTime: startTime || '07:00 AM',
      workersRequired: parseInt(workersRequired, 10),
      wage: parseFloat(wage),
      village: village || req.user.village,
      fieldLocation: fieldLocation || '',
      description: description || ''
    });

    res.status(201).json({
      success: true,
      message: 'Job published successfully.',
      job: newJob
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/jobs/:id - Get specific job details
router.get('/:id', (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    const applications = Storage.getApplicationsByJob(job.id);
    const attendance = Storage.getAttendanceByJob(job.id);
    const payments = Storage.getPaymentsByJob(job.id);

    res.json({
      success: true,
      job: {
        ...job,
        applications,
        attendance,
        payments
      }
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/jobs/:id - Update job (Farmer only, must own job)
router.put('/:id', authenticate, requireRole('FARMER'), validateJobUpdate, (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    if (job.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden: You can only edit your own jobs.' });
    }

    const allowedUpdates = ['crop', 'workType', 'date', 'startTime', 'workersRequired', 'wage', 'village', 'fieldLocation', 'description', 'status'];
    const updates = {};

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'workersRequired') updates[field] = parseInt(req.body[field], 10);
        else if (field === 'wage') updates[field] = parseFloat(req.body[field]);
        else updates[field] = sanitizeString(req.body[field]);
      }
    });

    const updatedJob = Storage.updateJob(job.id, updates);

    res.json({
      success: true,
      message: 'Job updated successfully.',
      job: updatedJob
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/jobs/:id - Delete or Cancel job (Farmer only, must own job)
router.delete('/:id', authenticate, requireRole('FARMER'), (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    if (job.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden: You can only cancel your own jobs.' });
    }

    // Mark as CANCELLED
    Storage.updateJob(job.id, { status: 'CANCELLED' });

    res.json({
      success: true,
      message: 'Job cancelled successfully.'
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs/:id/apply - Worker expresses interest in a job
router.post('/:id/apply', authenticate, requireRole('WORKER'), (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    if (['COMPLETED', 'CANCELLED'].includes(job.status)) {
      return res.status(400).json({ success: false, error: 'This job is no longer accepting workers.' });
    }

    // Check if worker already applied
    const existing = Storage.findApplication(job.id, req.user.id);
    if (existing) {
      return res.status(400).json({
        success: false,
        error: `You have already expressed interest for this job (Status: ${existing.status}).`
      });
    }

    const application = Storage.createApplication({
      jobId: job.id,
      workerId: req.user.id,
      workerName: req.user.name,
      workerPhone: req.user.phone,
      workerVillage: req.user.village || ''
    });

    res.status(201).json({
      success: true,
      message: 'Interest submitted successfully! The farmer can now confirm you.',
      application
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/jobs/:id/applications - Get all applications for a job (Farmer only)
router.get('/:id/applications', authenticate, requireRole('FARMER'), (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    if (job.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden: You can only view applicants for your own jobs.' });
    }

    const applications = Storage.getApplicationsByJob(job.id);
    res.json({
      success: true,
      count: applications.length,
      applications
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs/:id/confirm-worker - Farmer confirms or rejects a worker
router.post('/:id/confirm-worker', authenticate, requireRole('FARMER'), (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    if (job.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden: You can only confirm workers on your own jobs.' });
    }

    const { workerId, status } = req.body;
    if (!workerId || typeof workerId !== 'string') {
      return res.status(400).json({ success: false, error: 'Valid Worker ID is required.' });
    }

    const validStatuses = ['CONFIRMED', 'REJECTED', 'APPLIED'];
    const newStatus = (status || 'CONFIRMED').toUpperCase();
    if (!validStatuses.includes(newStatus)) {
      return res.status(400).json({ success: false, error: 'Invalid application status.' });
    }

    const updatedApp = Storage.updateApplicationStatus(job.id, workerId, newStatus);
    if (!updatedApp) {
      return res.status(404).json({ success: false, error: 'Worker application not found for this job.' });
    }

    // If confirmed, initialize default payment record if not present
    if (newStatus === 'CONFIRMED') {
      const existingPay = Storage.findPayment(job.id, workerId);
      if (!existingPay) {
        Storage.setPayment(job.id, workerId, job.wage, 'PENDING', req.user.id);
      }
    }

    res.json({
      success: true,
      message: `Worker status updated to ${newStatus}.`,
      application: updatedApp
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs/:id/attendance - Farmer marks attendance (PRESENT / ABSENT)
router.post('/:id/attendance', authenticate, requireRole('FARMER'), (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    if (job.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden: You can only mark attendance for your own jobs.' });
    }

    const { workerId, status } = req.body;
    if (!workerId || typeof workerId !== 'string') {
      return res.status(400).json({ success: false, error: 'Valid Worker ID is required.' });
    }

    const upperStatus = (status || '').toUpperCase();
    if (!['PRESENT', 'ABSENT'].includes(upperStatus)) {
      return res.status(400).json({ success: false, error: 'Attendance status must be PRESENT or ABSENT.' });
    }

    const record = Storage.setAttendance(job.id, workerId, upperStatus, req.user.id);

    // If job was OPEN/FULL, transition to IN_PROGRESS when attendance is recorded
    if (['OPEN', 'FULL'].includes(job.status)) {
      Storage.updateJob(job.id, { status: 'IN_PROGRESS' });
    }

    res.json({
      success: true,
      message: `Attendance recorded as ${upperStatus}.`,
      attendance: record
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs/:id/payment - Farmer marks payment (PAID / PENDING)
router.post('/:id/payment', authenticate, requireRole('FARMER'), (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    if (job.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden: You can only mark payment for your own jobs.' });
    }

    const { workerId, status, amount } = req.body;
    if (!workerId || typeof workerId !== 'string') {
      return res.status(400).json({ success: false, error: 'Valid Worker ID is required.' });
    }

    const upperStatus = (status || '').toUpperCase();
    if (!['PAID', 'PENDING'].includes(upperStatus)) {
      return res.status(400).json({ success: false, error: 'Payment status must be PAID or PENDING.' });
    }

    let paymentAmount = job.wage;
    if (amount !== undefined) {
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount < 0 || parsedAmount > 100000) {
        return res.status(400).json({ success: false, error: 'Payment amount must be a valid non-negative number.' });
      }
      paymentAmount = parsedAmount;
    }

    const record = Storage.setPayment(job.id, workerId, paymentAmount, upperStatus, req.user.id);

    res.json({
      success: true,
      message: `Payment status recorded as ${upperStatus}.`,
      payment: record
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs/:id/complete - Farmer marks job COMPLETED
router.post('/:id/complete', authenticate, requireRole('FARMER'), (req, res, next) => {
  try {
    const job = Storage.findJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found.' });
    }

    if (job.farmerId !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden: You can only complete your own jobs.' });
    }

    const updatedJob = Storage.updateJob(job.id, { status: 'COMPLETED' });

    res.json({
      success: true,
      message: 'Job has been marked as COMPLETED.',
      job: updatedJob
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
