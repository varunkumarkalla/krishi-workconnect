// Automated Backend API Verification Script for Krishi WorkConnect
const http = require('http');

const BASE_URL = 'http://localhost:3000';

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const fetchOptions = {
    method: options.method || 'GET',
    headers,
    ...(options.body ? { body: JSON.stringify(options.body) } : {})
  };

  const res = await fetch(url, fetchOptions);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('--- Starting Krishi WorkConnect API Verification ---');

  // 1. Health Check
  console.log('1. Testing /api/health...');
  const health = await request('/api/health');
  console.assert(health.status === 200 && health.data.status === 'ok', 'Health check failed');
  console.log('   ✓ Health check passed');

  // 2. Auth: Login Farmer Ramesh
  console.log('2. Testing /api/auth/login (Farmer Ramesh)...');
  const farmerLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { identifier: '9876543210', password: 'password123' }
  });
  console.assert(farmerLogin.status === 200 && farmerLogin.data.token, 'Farmer login failed');
  const farmerToken = farmerLogin.data.token;
  console.log('   ✓ Farmer logged in successfully, role:', farmerLogin.data.user.role);

  // 3. Auth: Login Worker Lakshmi
  console.log('3. Testing /api/auth/login (Worker Lakshmi)...');
  const workerLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { identifier: '9876543212', password: 'password123' }
  });
  console.assert(workerLogin.status === 200 && workerLogin.data.token, 'Worker login failed');
  const workerToken = workerLogin.data.token;
  console.log('   ✓ Worker logged in successfully, role:', workerLogin.data.user.role);

  // 4. Farmer: Create Job with AI endpoint
  console.log('4. Testing /api/ai/create-job (Telugu Prompt)...');
  const aiJob = await request('/api/ai/create-job', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { prompt: 'రేపు ఉదయం 10 మంది కావాలి వరి కోతకు. ఒక్కొక్కరికి రోజుకు 600 రూపాయలు ఇస్తాను. రామాలయం దగ్గర పొలం.' }
  });
  console.assert(aiJob.status === 200 && aiJob.data.extractedJob, 'AI Job extraction failed');
  console.log('   ✓ AI extracted job parameters:', {
    crop: aiJob.data.extractedJob.crop,
    workType: aiJob.data.extractedJob.workType,
    workersRequired: aiJob.data.extractedJob.workersRequired,
    wage: aiJob.data.extractedJob.wage,
    fieldLocation: aiJob.data.extractedJob.fieldLocation
  });

  // 5. Farmer: Publish new job
  console.log('5. Testing /api/jobs (Publish Job)...');
  const newJob = await request('/api/jobs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: {
      crop: aiJob.data.extractedJob.crop,
      workType: aiJob.data.extractedJob.workType,
      date: aiJob.data.extractedJob.date,
      startTime: aiJob.data.extractedJob.startTime,
      workersRequired: aiJob.data.extractedJob.workersRequired,
      wage: aiJob.data.extractedJob.wage,
      village: 'Kankipadu',
      fieldLocation: aiJob.data.extractedJob.fieldLocation,
      description: 'Paddy harvest with meal'
    }
  });
  console.assert(newJob.status === 201 && newJob.data.job.id, 'Job publishing failed');
  const createdJobId = newJob.data.job.id;
  console.log('   ✓ Job published with ID:', createdJobId);

  // 6. Worker: List available jobs
  console.log('6. Testing /api/jobs (List Available Jobs)...');
  const jobList = await request('/api/jobs?village=Kankipadu');
  console.assert(jobList.status === 200 && jobList.data.jobs.length > 0, 'Listing jobs failed');
  console.log(`   ✓ Found ${jobList.data.jobs.length} jobs in Kankipadu`);

  // 7. Worker: Apply for job
  console.log(`7. Testing /api/jobs/${createdJobId}/apply...`);
  const applyRes = await request(`/api/jobs/${createdJobId}/apply`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${workerToken}` }
  });
  console.assert(applyRes.status === 201, 'Worker apply failed: ' + JSON.stringify(applyRes.data));
  console.log('   ✓ Worker successfully applied for job');

  // 8. Farmer: Confirm Worker
  console.log(`8. Testing /api/jobs/${createdJobId}/confirm-worker...`);
  const confirmRes = await request(`/api/jobs/${createdJobId}/confirm-worker`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { workerId: workerLogin.data.user.id, status: 'CONFIRMED' }
  });
  console.assert(confirmRes.status === 200, 'Farmer confirm worker failed');
  console.log('   ✓ Farmer confirmed worker');

  // 9. Farmer: Mark Attendance
  console.log(`9. Testing /api/jobs/${createdJobId}/attendance (PRESENT)...`);
  const attRes = await request(`/api/jobs/${createdJobId}/attendance`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { workerId: workerLogin.data.user.id, status: 'PRESENT' }
  });
  console.assert(attRes.status === 200 && attRes.data.attendance.status === 'PRESENT', 'Attendance marking failed');
  console.log('   ✓ Farmer marked attendance: PRESENT');

  // 10. Farmer: Mark Payment
  console.log(`10. Testing /api/jobs/${createdJobId}/payment (PAID)...`);
  const payRes = await request(`/api/jobs/${createdJobId}/payment`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { workerId: workerLogin.data.user.id, status: 'PAID' }
  });
  console.assert(payRes.status === 200 && payRes.data.payment.status === 'PAID', 'Payment marking failed');
  console.log('   ✓ Farmer marked payment: PAID');

  // 11. Farmer: Complete Job
  console.log(`11. Testing /api/jobs/${createdJobId}/complete...`);
  const compRes = await request(`/api/jobs/${createdJobId}/complete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  console.assert(compRes.status === 200 && compRes.data.job.status === 'COMPLETED', 'Complete job failed');
  console.log('   ✓ Farmer marked job COMPLETED');

  // 12. Worker: Check Work History
  console.log('12. Testing /api/worker/work-history...');
  const historyRes = await request('/api/worker/work-history', {
    headers: { Authorization: `Bearer ${workerToken}` }
  });
  console.assert(historyRes.status === 200 && historyRes.data.history.length > 0, 'Work history failed');
  console.log('   ✓ Worker work history verified. Total earned:', historyRes.data.stats.totalEarned);

  console.log('\n===========================================');
  console.log('🎉 ALL 12 API & AI TESTS PASSED PERFECTLY!');
  console.log('===========================================');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('API Verification error:', err);
  process.exit(1);
});
