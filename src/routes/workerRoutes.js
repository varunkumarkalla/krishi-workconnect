const express = require('express');
const Storage = require('../db/storage');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/worker/applications - Worker's active applications & upcoming jobs
router.get('/applications', authenticate, requireRole('WORKER'), (req, res, next) => {
  try {
    const workerId = req.user.id;
    const workerApps = Storage.getApplicationsByWorker(workerId);

    const enrichedApplications = workerApps.map((app) => {
      const job = Storage.findJobById(app.jobId);
      const attendance = Storage.findAttendance(app.jobId, workerId);
      const payment = Storage.findPayment(app.jobId, workerId);

      return {
        ...app,
        job: job || null,
        attendance: attendance || null,
        payment: payment || null
      };
    });

    // Filter into active / upcoming vs past
    const active = enrichedApplications.filter(
      (item) => item.job && ['OPEN', 'FULL', 'IN_PROGRESS'].includes(item.job.status)
    );

    res.json({
      success: true,
      count: active.length,
      applications: active
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/worker/work-history - Worker's past work, attendance, and earnings
router.get('/work-history', authenticate, requireRole('WORKER'), (req, res, next) => {
  try {
    const workerId = req.user.id;
    const workerApps = Storage.getApplicationsByWorker(workerId);

    const history = workerApps
      .map((app) => {
        const job = Storage.findJobById(app.jobId);
        const attendance = Storage.findAttendance(app.jobId, workerId);
        const payment = Storage.findPayment(app.jobId, workerId);

        return {
          applicationId: app.id,
          jobId: app.jobId,
          status: app.status,
          appliedAt: app.appliedAt,
          job: job || null,
          attendance: attendance ? attendance.status : 'NOT_MARKED',
          paymentStatus: payment ? payment.status : 'PENDING',
          wageEarned: payment && payment.status === 'PAID' ? payment.amount : (job ? job.wage : 0)
        };
      })
      .filter((item) => item.job !== null);

    // Calculate worker total stats
    const totalJobsCompleted = history.filter((h) => h.job.status === 'COMPLETED' || h.attendance === 'PRESENT').length;
    const totalEarned = history
      .filter((h) => h.paymentStatus === 'PAID')
      .reduce((sum, h) => sum + (h.wageEarned || 0), 0);
    const pendingPayment = history
      .filter((h) => h.paymentStatus === 'PENDING' && (h.status === 'CONFIRMED' || h.attendance === 'PRESENT'))
      .reduce((sum, h) => sum + (h.job ? h.job.wage : 0), 0);

    res.json({
      success: true,
      stats: {
        totalJobsCompleted,
        totalEarned,
        pendingPayment
      },
      history
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
