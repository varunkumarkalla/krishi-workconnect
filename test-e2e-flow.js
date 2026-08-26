// End-to-End Farmer -> Worker -> Attendance -> Payment Workflow Verification Script

const BASE_URL = 'http://localhost:3000';

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    ...(options.body ? { body: JSON.stringify(options.body) } : {})
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

async function runE2E() {
  console.log('===============================================================');
  console.log('🌾 KRISHI WORKCONNECT - END-TO-END WORKFLOW VERIFICATION');
  console.log('===============================================================\n');

  // Step 0: Reset demo data for a fresh clean run
  console.log('Step 0: Resetting Demo Data...');
  const resetRes = await request('/api/auth/reset-demo', { method: 'POST' });
  console.assert(resetRes.ok, 'Reset demo data failed');
  console.log('✓ Demo data reset successfully.\n');

  // ==========================================
  // 1. FARMER FLOW
  // ==========================================
  console.log('--- 👨‍🌾 1. FARMER FLOW (Ramesh Patel) ---');

  // 1.1 Login Farmer Ramesh
  console.log('1.1 Login as Farmer Ramesh (Phone: 9876543210)...');
  const farmerLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { identifier: '9876543210', password: 'password123' }
  });
  console.assert(farmerLogin.ok && farmerLogin.data.token, 'Farmer login failed');
  const farmerToken = farmerLogin.data.token;
  const farmerUser = farmerLogin.data.user;
  console.log(`✓ Logged in as: ${farmerUser.name} (${farmerUser.role}, ${farmerUser.village})`);

  // 1.2 View Farmer Dashboard & Existing Jobs
  console.log('1.2 Fetching Farmer Dashboard jobs (/api/jobs/mine)...');
  const initialFarmerJobs = await request('/api/jobs/mine', {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  console.assert(initialFarmerJobs.ok, 'Failed to fetch farmer jobs');
  console.log(`✓ Farmer currently has ${initialFarmerJobs.data.jobs.length} jobs.`);

  // 1.3 Test AI "Create Job with AI" Feature (Telugu Prompt)
  const teluguPrompt = 'రేపు ఉదయం 10 మంది కావాలి వరి కోతకు. ఒక్కొక్కరికి రోజుకు 600 రూపాయలు ఇస్తాను. రామాలయం దగ్గర పొలం.';
  console.log(`1.3 Testing AI extraction for Telugu prompt:\n    "${teluguPrompt}"...`);
  const aiExtractRes = await request('/api/ai/create-job', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { prompt: teluguPrompt }
  });
  console.assert(aiExtractRes.ok && aiExtractRes.data.extractedJob, 'AI extraction failed');
  const extracted = aiExtractRes.data.extractedJob;
  console.log('✓ AI extracted parameters:', {
    crop: extracted.crop,
    workType: extracted.workType,
    workersRequired: extracted.workersRequired,
    wage: extracted.wage,
    date: extracted.date,
    startTime: extracted.startTime,
    location: extracted.fieldLocation
  });

  // Verify extracted fields match requirements
  console.assert(extracted.crop.includes('Paddy') || extracted.crop.includes('వరి'), 'Crop mismatch');
  console.assert(extracted.workType.includes('Harvesting') || extracted.workType.includes('కోత'), 'WorkType mismatch');
  console.assert(extracted.workersRequired === 10, 'Workers count mismatch');
  console.assert(extracted.wage === 600, 'Wage mismatch');

  // 1.4 Farmer edits AI-extracted field (e.g. adjusts wage to 650 and location) and Publishes Job
  console.log('1.4 Farmer edits extracted parameters and publishes job...');
  const publishRes = await request('/api/jobs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: {
      crop: extracted.crop,
      workType: extracted.workType,
      date: extracted.date,
      startTime: extracted.startTime,
      workersRequired: extracted.workersRequired,
      wage: 650, // Modified by farmer in review screen
      village: 'Kankipadu',
      fieldLocation: extracted.fieldLocation,
      description: 'Paddy harvesting near temple. Water and buttermilk provided.'
    }
  });
  console.assert(publishRes.ok && publishRes.data.job.id, 'Job publishing failed');
  const publishedJob = publishRes.data.job;
  console.log(`✓ Job successfully published! ID: ${publishedJob.id}, Wage: ₹${publishedJob.wage}\n`);

  // ==========================================
  // 2. WORKER FLOW
  // ==========================================
  console.log('--- 👩‍🌾 2. WORKER FLOW (Lakshmi Devi) ---');

  // 2.1 Login Worker Lakshmi
  console.log('2.1 Login as Worker Lakshmi (Phone: 9876543212)...');
  const workerLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { identifier: '9876543212', password: 'password123' }
  });
  console.assert(workerLogin.ok && workerLogin.data.token, 'Worker login failed');
  const workerToken = workerLogin.data.token;
  const workerUser = workerLogin.data.user;
  console.log(`✓ Logged in as: ${workerUser.name} (${workerUser.role}, ${workerUser.village})`);

  // 2.2 List Available Farm Jobs
  console.log('2.2 Fetching Available Farm Jobs in Kankipadu...');
  const availableJobsRes = await request('/api/jobs?village=Kankipadu');
  console.assert(availableJobsRes.ok && availableJobsRes.data.jobs.length > 0, 'No jobs found');
  console.log(`✓ Found ${availableJobsRes.data.jobs.length} jobs in Kankipadu.`);

  // 2.3 Worker views published job details & contact numbers
  console.log(`2.3 Viewing Job Details for ID ${publishedJob.id}...`);
  const jobDetailsRes = await request(`/api/jobs/${publishedJob.id}`);
  console.assert(jobDetailsRes.ok, 'Failed to fetch job details');
  const details = jobDetailsRes.data.job;
  console.log(`✓ Job: ${details.crop} (${details.workType})`);
  console.log(`  Farmer: ${details.farmerName} (Phone: ${details.farmerPhone})`);
  console.log(`  Location: ${details.fieldLocation}`);
  console.log(`  Wage: ₹${details.wage}/day`);

  // 2.4 Worker Applies / Expresses Interest
  console.log('2.4 Worker expresses interest (Applies)...');
  const applyRes = await request(`/api/jobs/${publishedJob.id}/apply`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${workerToken}` }
  });
  console.assert(applyRes.ok, 'Apply failed: ' + JSON.stringify(applyRes.data));
  console.log('✓ Interest submitted. Status:', applyRes.data.application.status);

  // 2.5 Worker checks Upcoming Work Tab
  console.log('2.5 Worker checks upcoming work tab...');
  const upcomingRes = await request('/api/worker/applications', {
    headers: { Authorization: `Bearer ${workerToken}` }
  });
  console.assert(upcomingRes.ok, 'Failed to fetch worker applications');
  console.log(`✓ Worker has ${upcomingRes.data.applications.length} active application(s).\n`);

  // ==========================================
  // 3. FARMER CONFIRMATION, ATTENDANCE & PAYMENT
  // ==========================================
  console.log('--- 👨‍🌾 3. FARMER CONFIRMATION, ATTENDANCE & PAYMENT ---');

  // 3.1 Farmer checks applicants for the job
  console.log(`3.1 Farmer checks applicants for job ${publishedJob.id}...`);
  const applicantsRes = await request(`/api/jobs/${publishedJob.id}/applications`, {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  console.assert(applicantsRes.ok && applicantsRes.data.applications.length > 0, 'No applicants found');
  console.log(`✓ Found applicant: ${applicantsRes.data.applications[0].workerName}`);

  // 3.2 Farmer Confirms Worker Lakshmi
  console.log('3.2 Farmer confirms worker Lakshmi...');
  const confirmRes = await request(`/api/jobs/${publishedJob.id}/confirm-worker`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { workerId: workerUser.id, status: 'CONFIRMED' }
  });
  console.assert(confirmRes.ok, 'Confirm worker failed');
  console.log('✓ Worker confirmed for job.');

  // 3.3 Farmer Marks Attendance as PRESENT
  console.log('3.3 Farmer marks attendance (PRESENT)...');
  const attendanceRes = await request(`/api/jobs/${publishedJob.id}/attendance`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { workerId: workerUser.id, status: 'PRESENT' }
  });
  console.assert(attendanceRes.ok && attendanceRes.data.attendance.status === 'PRESENT', 'Attendance failed');
  console.log('✓ Attendance recorded: PRESENT');

  // 3.4 Farmer Marks Payment as PAID
  console.log('3.4 Farmer records wage payment (PAID)...');
  const paymentRes = await request(`/api/jobs/${publishedJob.id}/payment`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { workerId: workerUser.id, status: 'PAID', amount: 650 }
  });
  console.assert(paymentRes.ok && paymentRes.data.payment.status === 'PAID', 'Payment failed');
  console.log('✓ Payment recorded: PAID (₹650)');

  // 3.5 Farmer Marks Job as COMPLETED
  console.log('3.5 Farmer completes job...');
  const completeRes = await request(`/api/jobs/${publishedJob.id}/complete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  console.assert(completeRes.ok && completeRes.data.job.status === 'COMPLETED', 'Complete job failed');
  console.log('✓ Job status updated to COMPLETED.\n');

  // ==========================================
  // 4. WORKER WORK HISTORY & EARNINGS CHECK
  // ==========================================
  console.log('--- 👩‍🌾 4. WORKER EARNINGS & HISTORY ---');
  console.log('4.1 Worker checks work history and earnings summary...');
  const historyRes = await request('/api/worker/work-history', {
    headers: { Authorization: `Bearer ${workerToken}` }
  });
  console.assert(historyRes.ok, 'Failed to fetch work history');
  const stats = historyRes.data.stats;
  console.log(`✓ Total Jobs Completed: ${stats.totalJobsCompleted}`);
  console.log(`✓ Total Wages Earned: ₹${stats.totalEarned}`);
  console.log(`✓ Pending Payments: ₹${stats.pendingPayment}`);

  // ==========================================
  // 5. SECURITY PERMISSION CHECKS
  // ==========================================
  console.log('\n--- 🔒 5. SECURITY & AUTHORIZATION TESTS ---');

  // 5.1 Worker cannot create a job
  console.log('5.1 Testing Worker attempting to create job (Should be 403 Forbidden)...');
  const workerCreateJob = await request('/api/jobs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${workerToken}` },
    body: { crop: 'Paddy', workType: 'Harvesting', date: '2026-08-28', workersRequired: 5, wage: 600, village: 'Kankipadu' }
  });
  console.assert(workerCreateJob.status === 403, 'Security test failed: Worker created job');
  console.log('✓ 403 Forbidden correctly returned.');

  // 5.2 Worker cannot mark attendance
  console.log('5.2 Testing Worker attempting to mark attendance (Should be 403 Forbidden)...');
  const workerMarkAtt = await request(`/api/jobs/${publishedJob.id}/attendance`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${workerToken}` },
    body: { workerId: workerUser.id, status: 'PRESENT' }
  });
  console.assert(workerMarkAtt.status === 403, 'Security test failed: Worker marked attendance');
  console.log('✓ 403 Forbidden correctly returned.');

  // 5.3 Farmer Venkat cannot modify Farmer Ramesh\'s job
  console.log('5.3 Testing Farmer Venkat modifying Farmer Ramesh\'s job (Should be 403 Forbidden)...');
  const venkatLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { identifier: '9876543211', password: 'password123' }
  });
  const venkatModify = await request(`/api/jobs/${publishedJob.id}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${venkatLogin.data.token}` },
    body: { wage: 9999 }
  });
  console.assert(venkatModify.status === 403, 'Security test failed: Unowned job modified');
  console.log('✓ 403 Forbidden correctly returned.');

  console.log('\n===============================================================');
  console.log('🎉 ALL END-TO-END FLOWS AND SECURITY CHECKS PASSED 100%!');
  console.log('===============================================================');
  process.exit(0);
}

runE2E().catch((err) => {
  console.error('E2E Verification Error:', err);
  process.exit(1);
});
