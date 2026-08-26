const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// In-memory data store
let db = {
  users: [],
  jobs: [],
  applications: [],
  attendance: [],
  payments: []
};

// High-performance O(1) in-memory index maps
const userById = new Map();
const userByPhone = new Map();
const userByEmail = new Map();
const jobById = new Map();
const appsByJob = new Map();
const appsByWorker = new Map();
const appByJobAndWorker = new Map();
const attByJob = new Map();
const attByJobAndWorker = new Map();
const payByJob = new Map();
const payByWorker = new Map();
const payByJobAndWorker = new Map();

// Helper to rebuild all relational index maps
function rebuildIndexes() {
  userById.clear();
  userByPhone.clear();
  userByEmail.clear();
  jobById.clear();
  appsByJob.clear();
  appsByWorker.clear();
  appByJobAndWorker.clear();
  attByJob.clear();
  attByJobAndWorker.clear();
  payByJob.clear();
  payByWorker.clear();
  payByJobAndWorker.clear();

  for (const u of db.users) {
    if (u.id) userById.set(u.id, u);
    if (u.phone) userByPhone.set(u.phone, u);
    if (u.email) userByEmail.set(u.email.toLowerCase(), u);
  }

  for (const j of db.jobs) {
    if (j.id) jobById.set(j.id, j);
  }

  for (const a of db.applications) {
    if (!appsByJob.has(a.jobId)) appsByJob.set(a.jobId, []);
    appsByJob.get(a.jobId).push(a);

    if (!appsByWorker.has(a.workerId)) appsByWorker.set(a.workerId, []);
    appsByWorker.get(a.workerId).push(a);

    appByJobAndWorker.set(`${a.jobId}_${a.workerId}`, a);
  }

  for (const att of db.attendance) {
    if (!attByJob.has(att.jobId)) attByJob.set(att.jobId, []);
    attByJob.get(att.jobId).push(att);

    attByJobAndWorker.set(`${att.jobId}_${att.workerId}`, att);
  }

  for (const p of db.payments) {
    if (!payByJob.has(p.jobId)) payByJob.set(p.jobId, []);
    payByJob.get(p.jobId).push(p);

    if (!payByWorker.has(p.workerId)) payByWorker.set(p.workerId, []);
    payByWorker.get(p.workerId).push(p);

    payByJobAndWorker.set(`${p.jobId}_${p.workerId}`, p);
  }
}

let isPersisting = false;
let needsPersist = false;

// Efficient asynchronous disk persistence
function persist(sync = false) {
  needsPersist = true;

  if (sync) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
      needsPersist = false;
    } catch (err) {
      console.error('[Storage] Error during sync persist:', err.message);
    }
    return;
  }

  if (isPersisting) return;
  isPersisting = true;

  setImmediate(() => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), 'utf-8', (err) => {
        isPersisting = false;
        if (err) {
          console.error('[Storage] Error during async persist:', err.message);
        } else {
          needsPersist = false;
        }
      });
    } catch (err) {
      isPersisting = false;
      console.error('[Storage] Error scheduling persist:', err.message);
    }
  });
}

// Helper to load database from disk or seed
function init() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      db = JSON.parse(data);
      rebuildIndexes();
      console.log('[Storage] Loaded database from disk with active indexes.');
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

  rebuildIndexes();
  persist(true);
  console.log('[Storage] Demo data seeded successfully.');
}

// Storage API abstraction
const Storage = {
  init,

  // Users (O(1) lookups)
  getUsers: () => db.users,
  findUserById: (id) => userById.get(id) || null,
  findUserByEmail: (email) => (email ? userByEmail.get(email.toLowerCase()) || null : null),
  findUserByPhone: (phone) => (phone ? userByPhone.get(phone) || null : null),
  createUser: (userData) => {
    const newUser = {
      id: 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      createdAt: new Date().toISOString(),
      ...userData
    };
    db.users.push(newUser);
    userById.set(newUser.id, newUser);
    if (newUser.phone) userByPhone.set(newUser.phone, newUser);
    if (newUser.email) userByEmail.set(newUser.email.toLowerCase(), newUser);
    persist();
    return newUser;
  },

  // Jobs (O(1) lookups)
  getJobs: () => db.jobs,
  findJobById: (id) => jobById.get(id) || null,
  createJob: (jobData) => {
    const newJob = {
      id: 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      status: 'OPEN',
      confirmedCount: 0,
      createdAt: new Date().toISOString(),
      ...jobData
    };
    db.jobs.push(newJob);
    jobById.set(newJob.id, newJob);
    persist();
    return newJob;
  },
  updateJob: (id, updateData) => {
    const job = jobById.get(id);
    if (!job) return null;
    Object.assign(job, updateData, { updatedAt: new Date().toISOString() });
    persist();
    return job;
  },
  deleteJob: (id) => {
    const idx = db.jobs.findIndex((j) => j.id === id);
    if (idx === -1) return false;
    db.jobs.splice(idx, 1);
    jobById.delete(id);
    persist();
    return true;
  },

  // Applications (O(1) lookups)
  getApplications: () => db.applications,
  findApplication: (jobId, workerId) => appByJobAndWorker.get(`${jobId}_${workerId}`) || null,
  getApplicationsByJob: (jobId) => appsByJob.get(jobId) || [],
  getApplicationsByWorker: (workerId) => appsByWorker.get(workerId) || [],
  createApplication: (appData) => {
    const newApp = {
      id: 'app_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      status: 'APPLIED',
      appliedAt: new Date().toISOString(),
      ...appData
    };
    db.applications.push(newApp);

    if (!appsByJob.has(newApp.jobId)) appsByJob.set(newApp.jobId, []);
    appsByJob.get(newApp.jobId).push(newApp);

    if (!appsByWorker.has(newApp.workerId)) appsByWorker.set(newApp.workerId, []);
    appsByWorker.get(newApp.workerId).push(newApp);

    appByJobAndWorker.set(`${newApp.jobId}_${newApp.workerId}`, newApp);

    persist();
    return newApp;
  },
  updateApplicationStatus: (jobId, workerId, status) => {
    const app = appByJobAndWorker.get(`${jobId}_${workerId}`);
    if (!app) return null;
    app.status = status;
    app.updatedAt = new Date().toISOString();
    
    // Update confirmedCount on job
    const jobApps = appsByJob.get(jobId) || [];
    const confirmedApps = jobApps.filter((a) => a.status === 'CONFIRMED');
    const job = jobById.get(jobId);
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

  // Attendance (O(1) lookups)
  getAttendanceByJob: (jobId) => attByJob.get(jobId) || [],
  findAttendance: (jobId, workerId) => attByJobAndWorker.get(`${jobId}_${workerId}`) || null,
  setAttendance: (jobId, workerId, status, markedBy) => {
    let record = attByJobAndWorker.get(`${jobId}_${workerId}`);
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

      if (!attByJob.has(jobId)) attByJob.set(jobId, []);
      attByJob.get(jobId).push(record);

      attByJobAndWorker.set(`${jobId}_${workerId}`, record);
    }
    persist();
    return record;
  },

  // Payments (O(1) lookups)
  getPaymentsByJob: (jobId) => payByJob.get(jobId) || [],
  findPayment: (jobId, workerId) => payByJobAndWorker.get(`${jobId}_${workerId}`) || null,
  getPaymentsByWorker: (workerId) => payByWorker.get(workerId) || [],
  setPayment: (jobId, workerId, amount, status, markedBy) => {
    let record = payByJobAndWorker.get(`${jobId}_${workerId}`);
    if (record) {
      record.status = status;
      record.amount = amount !== undefined ? amount : record.amount;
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

      if (!payByJob.has(jobId)) payByJob.set(jobId, []);
      payByJob.get(jobId).push(record);

      if (!payByWorker.has(workerId)) payByWorker.set(workerId, []);
      payByWorker.get(workerId).push(record);

      payByJobAndWorker.set(`${jobId}_${workerId}`, record);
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
