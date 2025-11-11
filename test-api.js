/**
 * Simple API Test Script
 * Tests the FuelEU Maritime Backend API endpoints
 */

const http = require('http');

function makeRequest(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function testAPI() {
  console.log('🧪 Testing FuelEU Maritime API\n');

  try {
    // Test health endpoint
    console.log('1️⃣  GET /health');
    const health = await makeRequest('/health');
    console.log(`   Status: ${health.status}`);
    console.log(`   Response: ${JSON.stringify(health.data, null, 2)}\n`);

    // Test GET all routes
    console.log('2️⃣  GET /api/v1/routes');
    const routes = await makeRequest('/api/v1/routes');
    console.log(`   Status: ${routes.status}`);
    console.log(`   Count: ${routes.data.count}`);
    console.log(`   First route: ${JSON.stringify(routes.data.data[0], null, 2)}\n`);

    // Test GET specific route
    console.log('3️⃣  GET /api/v1/routes/R001');
    const route = await makeRequest('/api/v1/routes/R001');
    console.log(`   Status: ${route.status}`);
    console.log(`   Route: ${JSON.stringify(route.data.data, null, 2)}\n`);

    // Test GET compliance balance
    console.log('4️⃣  GET /api/v1/compliance/cb?shipId=S001&year=2025');
    const compliance = await makeRequest('/api/v1/compliance/cb?shipId=S001&year=2025');
    console.log(`   Status: ${compliance.status}`);
    console.log(`   Compliance: ${JSON.stringify(compliance.data.data, null, 2)}\n`);

    // Test GET banking records
    console.log('5️⃣  GET /api/v1/banking/records?shipId=S001');
    const banking = await makeRequest('/api/v1/banking/records?shipId=S001');
    console.log(`   Status: ${banking.status}`);
    console.log(`   Banking records: ${JSON.stringify(banking.data, null, 2)}\n`);

    console.log('✅ All tests completed successfully!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run tests
testAPI();
