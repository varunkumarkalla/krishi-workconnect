// Security, RBAC & Validation Regression Test Suite for Krishi WorkConnect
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

async function runRegressionTests() {
  console.log('=================================================================');
  console.log('🔒 KRISHI WORKCONNECT - SECURITY & REGRESSION VERIFICATION');
  console.log('=================================================================\n');

  // Reset Demo Data
  await request('/api/auth/reset-demo', { method: 'POST' });

  // Get credentials
  const farmerLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { identifier: '9876543210', password: 'password123' }
  });
  const farmerToken = farmerLogin.data.token;

  const venkatLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { identifier: '9876543211', password: 'password123' }
  });
  const venkatToken = venkatLogin.data.token;

  const workerLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { identifier: '9876543212', password: 'password123' }
  });
  const workerToken = workerLogin.data.token;
  const workerId = workerLogin.data.user.id;

  let passedCount = 0;
  function assertTest(condition, name) {
    if (!condition) {
      console.error(`❌ FAILED: ${name}`);
      process.exit(1);
    }
    passedCount++;
    console.log(`  ✓ Test ${passedCount}: ${name}`);
  }

  console.log('--- 1. Authentication & JWT Security Tests ---');

  // 1. Missing Authorization header
  const noAuthRes = await request('/api/auth/me');
  assertTest(noAuthRes.status === 401, 'Protected route rejects missing Authorization header with 401');

  // 2. Invalid JWT token
  const invalidJwtRes = await request('/api/auth/me', {
    headers: { Authorization: 'Bearer thisisnotavalidtoken12345' }
  });
  assertTest(invalidJwtRes.status === 401, 'Protected route rejects forged/invalid JWT with 401');

  // 3. Malformed Authorization header
  const malformedAuthRes = await request('/api/auth/me', {
    headers: { Authorization: 'Basic dXNlcjpwYXNz' }
  });
  assertTest(malformedAuthRes.status === 401, 'Protected route rejects non-Bearer header with 401');

  console.log('\n--- 2. Role-Based Access Control (RBAC) Tests ---');

  // 4. Worker attempting to create job (403)
  const workerJobRes = await request('/api/jobs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${workerToken}` },
    body: { crop: 'Paddy', workType: 'Harvesting', date: '2026-08-28', workersRequired: 5, wage: 600, village: 'Kankipadu' }
  });
  assertTest(workerJobRes.status === 403, 'Worker cannot create jobs (403 Forbidden)');

  // 5. Worker attempting to mark attendance (403)
  const workerAttRes = await request('/api/jobs/job_103/attendance', {
    method: 'POST',
    headers: { Authorization: `Bearer ${workerToken}` },
    body: { workerId, status: 'PRESENT' }
  });
  assertTest(workerAttRes.status === 403, 'Worker cannot mark attendance (403 Forbidden)');

  // 6. Worker attempting to mark payment (403)
  const workerPayRes = await request('/api/jobs/job_103/payment', {
    method: 'POST',
    headers: { Authorization: `Bearer ${workerToken}` },
    body: { workerId, status: 'PAID' }
  });
  assertTest(workerPayRes.status === 403, 'Worker cannot mark payment (403 Forbidden)');

  // 7. Cross-farmer job edit (Farmer Venkat editing Farmer Ramesh job 103) (403)
  const crossEditRes = await request('/api/jobs/job_103', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${venkatToken}` },
    body: { wage: 900 }
  });
  assertTest(crossEditRes.status === 403, 'Farmer cannot edit another farmer\'s job (403 Forbidden)');

  // 8. Cross-farmer attendance marking (403)
  const crossAttRes = await request('/api/jobs/job_103/attendance', {
    method: 'POST',
    headers: { Authorization: `Bearer ${venkatToken}` },
    body: { workerId, status: 'ABSENT' }
  });
  assertTest(crossAttRes.status === 403, 'Farmer cannot mark attendance on unowned job (403 Forbidden)');

  // 9. Cross-farmer payment marking (403)
  const crossPayRes = await request('/api/jobs/job_103/payment', {
    method: 'POST',
    headers: { Authorization: `Bearer ${venkatToken}` },
    body: { workerId, status: 'PAID' }
  });
  assertTest(crossPayRes.status === 403, 'Farmer cannot mark payment on unowned job (403 Forbidden)');

  // 10. Cross-farmer job completion (403)
  const crossCompRes = await request('/api/jobs/job_103/complete', {
    method: 'POST',
    headers: { Authorization: `Bearer ${venkatToken}` }
  });
  assertTest(crossCompRes.status === 403, 'Farmer cannot complete another farmer\'s job (403 Forbidden)');

  console.log('\n--- 3. Input Validation & Boundary Tests ---');

  // 11. Creating job with negative wage (400)
  const negWageRes = await request('/api/jobs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { crop: 'Paddy', workType: 'Harvesting', date: '2026-08-28', workersRequired: 5, wage: -600, village: 'Kankipadu' }
  });
  assertTest(negWageRes.status === 400, 'Negative wage rejected with 400');

  // 12. Creating job with negative worker count (400)
  const negWorkersRes = await request('/api/jobs', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { crop: 'Paddy', workType: 'Harvesting', date: '2026-08-28', workersRequired: -5, wage: 600, village: 'Kankipadu' }
  });
  assertTest(negWorkersRes.status === 400, 'Negative/Zero workers required rejected with 400');

  // 13. Updating job with invalid negative wage (400)
  const updateNegWage = await request('/api/jobs/job_103', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { wage: -50 }
  });
  assertTest(updateNegWage.status === 400, 'Job update with negative wage rejected with 400');

  // 14. Non-existent Job ID (404)
  const notFoundJobRes = await request('/api/jobs/job_non_existent_999');
  assertTest(notFoundJobRes.status === 404, 'Non-existent job ID returns 404');

  // 15. Invalid Attendance Status (400)
  const invalidAttStatusRes = await request('/api/jobs/job_103/attendance', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { workerId, status: 'MAYBE_PRESENT' }
  });
  assertTest(invalidAttStatusRes.status === 400, 'Invalid attendance status string rejected with 400');

  // 16. Invalid Payment Status (400)
  const invalidPayStatusRes = await request('/api/jobs/job_103/payment', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { workerId, status: 'REFUNDED' }
  });
  assertTest(invalidPayStatusRes.status === 400, 'Invalid payment status string rejected with 400');

  // 17. Register duplicate phone number (409)
  const dupPhoneRes = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'Duplicate User', role: 'FARMER', phone: '9876543210', password: 'password123' }
  });
  assertTest(dupPhoneRes.status === 409, 'Duplicate phone number registration rejected with 409 Conflict');

  // 18. Register with short password < 6 chars (400)
  const shortPassRes = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'Short Pass User', role: 'WORKER', phone: '9998887776', password: '123' }
  });
  assertTest(shortPassRes.status === 400, 'Short password (< 6 chars) rejected with 400');

  // 19. AI Prompt length limit (400)
  const longPrompt = 'a'.repeat(2500);
  const longAiRes = await request('/api/ai/create-job', {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: { prompt: longPrompt }
  });
  assertTest(longAiRes.status === 400, 'Oversized AI prompt (>2000 chars) rejected with 400');

  console.log('\n=================================================================');
  console.log(`🎉 ALL ${passedCount} SECURITY & REGRESSION TESTS PASSED (100%)!`);
  console.log('=================================================================');
  process.exit(0);
}

runRegressionTests().catch((err) => {
  console.error('Regression suite error:', err);
  process.exit(1);
});
