const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// In-memory data store structure
let db = {
  users: [],
  jobs: [],
  applications: [],
  attendance: [],
  payments: []
};

// Helper to persist database to disk
function persist() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Storage] Error persisting database to disk:', err.message);
  }
}

// Helper to load database from disk or seed
function init() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      db = JSON.parse(data);
      console.log('[Storage] Loaded database from disk.');
    } else {
      console.log('[Storage] No existing database found. Seeding initial demo data...');
      seed();
    }
  } catch (err) {
    console.error('[Storage] Failed to read disk DB, initializing with seed data:', err.message);
    seed();
  }
}

// Seed demo users and initial jobs
function seed() {
  const salt = bcrypt.genSaltSync(10);
  const defaultPasswordHash = bcrypt.hashSync('password123', salt);

  const demoUsers = [
    {
      id: 'usr_farmer_1',
      name: 'Ramesh Patel',
      role: 'FARMER',
      phone: '9876543210',
      email: 'ramesh@krishi.test',
      village: 'Kankipadu',
      passwordHash: defaultPasswordHash,
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr_farmer_2',
      name: 'Venkat Reddy',
      role: 'FARMER',
      phone: '9876543211',
      email: 'venkat@krishi.test',
      village: 'Gollapudi',
      passwordHash: defaultPasswordHash,
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr_worker_1',
      name: 'Lakshmi Devi',
      role: 'WORKER',
      phone: '9876543212',
      email: 'lakshmi@krishi.test',
      village: 'Kankipadu',
      skills: ['Harvesting', 'Transplanting', 'Weeding'],
      passwordHash: defaultPasswordHash,
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr_worker_2',
      name: 'Raju Kumar',
      role: 'WORKER',
      phone: '9876543213',
      email: 'raju@krishi.test',
      village: 'Gollapudi',
      skills: ['Ploughing', 'Spraying', 'Harvesting'],
      passwordHash: defaultPasswordHash,
      createdAt: new Date().toISOString()
    }
  ];

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(today.getDate() + 2);

  const formatDate = (d) => d.toISOString().split('T')[0];

  const demoJobs = [
    {
      id: 'job_101',
      farmerId: 'usr_farmer_1',
      farmerName: 'Ramesh Patel',
      farmerPhone: '9876543210',
      crop: 'Paddy (వరి)',
      workType: 'Harvesting (కోత)',
      date: formatDate(tomorrow),
      startTime: '07:00 AM',
      workersRequired: 8,
      confirmedCount: 1,
      wage: 650,
      village: 'Kankipadu',
      fieldLocation: 'Near Ramalayam Temple, South Canal Bank',
      description: 'Paddy crop ready for harvesting. Food and drinking water provided in the field. Immediate daily wage payment.',
      status: 'OPEN',
      createdAt: new Date().toISOString()
    },
    {
      id: 'job_102',
      farmerId: 'usr_farmer_2',
      farmerName: 'Venkat Reddy',
      farmerPhone: '9876543211',
      crop: 'Cotton (ప్రత్తి)',
      workType: 'Picking (తీత)',
      date: formatDate(dayAfter),
      startTime: '06:30 AM',
      workersRequired: 12,
      confirmedCount: 0,
      wage: 600,
      village: 'Gollapudi',
      fieldLocation: 'Bypass Road, North Field #4',
      description: 'Second round of cotton picking. Tea and snacks provided at 10 AM and 4 PM.',
      status: 'OPEN',
      createdAt: new Date().toISOString()
    },
    {
      id: 'job_103',
      farmerId: 'usr_farmer_1',
      farmerName: 'Ramesh Patel',
      farmerPhone: '9876543210',
      crop: 'Chilli (మిర్చి)',
      workType: 'Plucking & Sorting (కోత మరియు గ్రేడింగ్)',
      date: formatDate(today),
      startTime: '07:00 AM',
      workersRequired: 5,
      confirmedCount: 2,
      wage: 700,
      village: 'Kankipadu',
      fieldLocation: 'Behind Primary School',
      description: 'Red chilli harvesting and initial grading. Work ends by 2:00 PM.',
      status: 'IN_PROGRESS',
      createdAt: new Date().toISOString()
    }
  ];

  const demoApplications = [
    {
      id: 'app_1',
      jobId: 'job_101',
      workerId: 'usr_worker_1',
      workerName: 'Lakshmi Devi',
      workerPhone: '9876543212',
      workerVillage: 'Kankipadu',
      status: 'CONFIRMED',
      appliedAt: new Date().toISOString()
    },
    {
      id: 'app_2',
      jobId: 'job_103',
      workerId: 'usr_worker_1',
      workerName: 'Lakshmi Devi',
      workerPhone: '9876543212',
      workerVillage: 'Kankipadu',
      status: 'CONFIRMED',
      appliedAt: new Date().toISOString()
    },
    {
      id: 'app_3',
      jobId: 'job_103',
      workerId: 'usr_worker_2',
      workerName: 'Raju Kumar',
      workerPhone: '9876543213',
      workerVillage: 'Gollapudi',
      status: 'CONFIRMED',
      appliedAt: new Date().toISOString()
    }
  ];

  const demoAttendance = [
    {
      id: 'att_1',
      jobId: 'job_103',
      workerId: 'usr_worker_1',
      status: 'PRESENT',
      markedAt: new Date().toISOString(),
      markedBy: 'usr_farmer_1'
    },
    {
      id: 'att_2',
      jobId: 'job_103',
      workerId: 'usr_worker_2',
      status: 'PRESENT',
      markedAt: new Date().toISOString(),
      markedBy: 'usr_farmer_1'
    }
  ];

  const demoPayments = [
    {
      id: 'pay_1',
      jobId: 'job_103',
      workerId: 'usr_worker_1',
      amount: 700,
      status: 'PAID',
      markedAt: new Date().toISOString(),
      markedBy: 'usr_farmer_1'
    },
    {
      id: 'pay_2',
      jobId: 'job_103',
      workerId: 'usr_worker_2',
      amount: 700,
      status: 'PENDING',
      markedAt: null,
      markedBy: null
    }
  ];

  db = {
    users: demoUsers,
    jobs: demoJobs,
    applications: demoApplications,
    attendance: demoAttendance,
    payments: demoPayments
  };

  persist();
  console.log('[Storage] Demo data seeded successfully.');
}

// Storage API abstraction (can be adapted to Firestore for Google Cloud Run)
const Storage = {
  // Initialize storage
  init,

  // Users
  getUsers: () => db.users,
  findUserById: (id) => db.users.find((u) => u.id === id),
  findUserByEmail: (email) => db.users.find((u) => u.email.toLowerCase() === (email || '').toLowerCase()),
  findUserByPhone: (phone) => db.users.find((u) => u.phone === phone),
  createUser: (userData) => {
    const newUser = {
      id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      createdAt: new Date().toISOString(),
      ...userData
    };
    db.users.push(newUser);
    persist();
    return newUser;
  },

  // Jobs
  getJobs: () => db.jobs,
  findJobById: (id) => db.jobs.find((j) => j.id === id),
  createJob: (jobData) => {
    const newJob = {
      id: 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      status: 'OPEN',
      confirmedCount: 0,
      createdAt: new Date().toISOString(),
      ...jobData
    };
    db.jobs.push(newJob);
    persist();
    return newJob;
  },
  updateJob: (id, updateData) => {
    const idx = db.jobs.findIndex((j) => j.id === id);
    if (idx === -1) return null;
    db.jobs[idx] = { ...db.jobs[idx], ...updateData, updatedAt: new Date().toISOString() };
    persist();
    return db.jobs[idx];
  },
  deleteJob: (id) => {
    const idx = db.jobs.findIndex((j) => j.id === id);
    if (idx === -1) return false;
    db.jobs.splice(idx, 1);
    persist();
    return true;
  },

  // Applications
  getApplications: () => db.applications,
  findApplication: (jobId, workerId) => db.applications.find((a) => a.jobId === jobId && a.workerId === workerId),
  getApplicationsByJob: (jobId) => db.applications.filter((a) => a.jobId === jobId),
  getApplicationsByWorker: (workerId) => db.applications.filter((a) => a.workerId === workerId),
  createApplication: (appData) => {
    const newApp = {
      id: 'app_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      status: 'APPLIED',
      appliedAt: new Date().toISOString(),
      ...appData
    };
    db.applications.push(newApp);
    persist();
    return newApp;
  },
  updateApplicationStatus: (jobId, workerId, status) => {
    const app = db.applications.find((a) => a.jobId === jobId && a.workerId === workerId);
    if (!app) return null;
    app.status = status;
    app.updatedAt = new Date().toISOString();
    
    // Update confirmedCount on job
    const confirmedApps = db.applications.filter((a) => a.jobId === jobId && a.status === 'CONFIRMED');
    const job = db.jobs.find((j) => j.id === jobId);
    if (job) {
      job.confirmedCount = confirmedApps.length;
      if (job.confirmedCount >= job.workersRequired && job.status === 'OPEN') {
        job.status = 'FULL';
      } else if (job.confirmedCount < job.workersRequired && job.status === 'FULL') {
        job.status = 'OPEN';
      }
    }
    
    persist();
    return app;
  },

  // Attendance
  getAttendanceByJob: (jobId) => db.attendance.filter((att) => att.jobId === jobId),
  findAttendance: (jobId, workerId) => db.attendance.find((att) => att.jobId === jobId && att.workerId === workerId),
  setAttendance: (jobId, workerId, status, markedBy) => {
    let record = db.attendance.find((att) => att.jobId === jobId && att.workerId === workerId);
    if (record) {
      record.status = status;
      record.markedAt = new Date().toISOString();
      record.markedBy = markedBy;
    } else {
      record = {
        id: 'att_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        jobId,
        workerId,
        status,
        markedAt: new Date().toISOString(),
        markedBy
      };
      db.attendance.push(record);
    }
    persist();
    return record;
  },

  // Payments
  getPaymentsByJob: (jobId) => db.payments.filter((p) => p.jobId === jobId),
  findPayment: (jobId, workerId) => db.payments.find((p) => p.jobId === jobId && p.workerId === workerId),
  getPaymentsByWorker: (workerId) => db.payments.filter((p) => p.workerId === workerId),
  setPayment: (jobId, workerId, amount, status, markedBy) => {
    let record = db.payments.find((p) => p.jobId === jobId && p.workerId === workerId);
    if (record) {
      record.status = status;
      record.amount = amount || record.amount;
      record.markedAt = status === 'PAID' ? new Date().toISOString() : record.markedAt;
      record.markedBy = markedBy;
    } else {
      record = {
        id: 'pay_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        jobId,
        workerId,
        amount,
        status,
        markedAt: status === 'PAID' ? new Date().toISOString() : null,
        markedBy
      };
      db.payments.push(record);
    }
    persist();
    return record;
  },

  // Reset database for tests / demo refresh
  resetDemoData: () => {
    seed();
  }
};

// Initialize on module load
Storage.init();

module.exports = Storage;
