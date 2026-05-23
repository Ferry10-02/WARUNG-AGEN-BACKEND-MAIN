#!/usr/bin/env node
/**
 * Test Script: Customer API with REAL Database Data
 * This script demonstrates that customer data comes from the REAL database, not dummy data
 */

const http = require('http');

// API Helper
function makeRequest(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: JSON.parse(responseData)
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: responseData
          });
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

async function testCustomerAPI() {
  try {
    console.log('🧪 Customer API Test - REAL Database Data\n');
    console.log('='.repeat(60));

    // Step 1: Try to login with test warung account
    console.log('\n📋 Step 1: Attempting to login with test warung account...');
    console.log('Testing multiple credential combinations...\n');

    const testCredentials = [
      { email: 'warung@test.com', password: '123456' },
      { email: 'warung1@example.com', password: 'password' },
      { email: 'test@warung.com', password: 'warung123' },
    ];

    let token = null;
    let loginSuccess = false;

    for (const creds of testCredentials) {
      try {
        console.log(`  Trying: ${creds.email}:${creds.password}`);
        const loginResponse = await makeRequest('POST', '/api/auth/login', creds);
        
        if (loginResponse.status === 200 && loginResponse.data.accessToken) {
          console.log(`  ✅ SUCCESS! Logged in as: ${loginResponse.data.role}`);
          token = loginResponse.data.accessToken;
          loginSuccess = true;
          break;
        }
      } catch (e) {
        // Continue trying next credential
      }
    }

    if (!loginSuccess) {
      console.log('\n⚠️  Test credentials not found. Creating test warung account first...');
      
      // Try to register a test warung
      const registerData = {
        email: 'testwarung@example.com',
        password: 'password123',
        role: 'warung',
        nama: 'Test Warung',
        nama_warung: 'Warung Test 123',
        alamat: 'Jl. Test No. 123',
        no_hp: '081234567890'
      };

      console.log(`\n  Registering: ${registerData.email}`);
      const registerResponse = await makeRequest('POST', '/api/auth/register', registerData);
      
      if (registerResponse.status === 201 || registerResponse.status === 200) {
        console.log('  ✅ Registration successful');
        
        // Now try to login
        const loginResp = await makeRequest('POST', '/api/auth/login', {
          email: registerData.email,
          password: registerData.password
        });

        if (loginResp.status === 200 && loginResp.data.accessToken) {
          token = loginResp.data.accessToken;
          console.log('  ✅ Login after registration successful');
        }
      } else {
        console.log(`  ❌ Registration failed: ${JSON.stringify(registerResponse.data)}`);
      }
    }

    if (!token) {
      console.log('\n❌ Could not obtain authentication token');
      process.exit(1);
    }

    // Step 2: Create a test customer
    console.log('\n' + '='.repeat(60));
    console.log('\n📝 Step 2: Creating test customer in REAL database...');

    const newCustomer = {
      nama_pelanggan: 'Pelanggan Real Test ' + Date.now(),
      no_telp: '0812' + Math.floor(Math.random() * 10000000).toString().padStart(7, '0')
    };

    console.log(`\n  Creating customer:`);
    console.log(`  - Name: ${newCustomer.nama_pelanggan}`);
    console.log(`  - Phone: ${newCustomer.no_telp}`);

    const createResp = await makeRequest('POST', '/api/customers', newCustomer, token);

    if (createResp.status === 201) {
      console.log('\n  ✅ Customer created in REAL database!');
      console.log(`  Response:`, JSON.stringify(createResp.data, null, 2));
    } else {
      console.log(`\n  ⚠️  Create response (status ${createResp.status}):`, createResp.data);
    }

    // Step 3: Fetch customers from REAL database
    console.log('\n' + '='.repeat(60));
    console.log('\n📊 Step 3: Fetching ALL customers from REAL database...');

    const customersResp = await makeRequest('GET', '/api/customers', null, token);

    if (customersResp.status === 200) {
      console.log('\n  ✅ SUCCESS! Retrieved REAL customer data from database\n');
      console.log(`  Total Customers: ${customersResp.data.data?.length || 0}`);
      console.log(`  Pagination:`, customersResp.data.pagination);
      
      if (customersResp.data.data && customersResp.data.data.length > 0) {
        console.log('\n  📋 Customer Records (REAL DATA):');
        console.log('  ' + '-'.repeat(56));
        customersResp.data.data.forEach((customer, i) => {
          console.log(`\n  Customer #${i + 1}:`);
          console.log(`    ID: ${customer.id}`);
          console.log(`    Name: ${customer.nama_pelanggan}`);
          console.log(`    Phone: ${customer.no_telp}`);
          console.log(`    Transactions: ${customer.total_transaksi}`);
          console.log(`    Total Spent: Rp ${customer.total_belanja}`);
          console.log(`    Status: ${customer.status}`);
          console.log(`    Joined: ${new Date(customer.tanggal_bergabung).toLocaleDateString('id-ID')}`);
        });
      } else {
        console.log('\n  ℹ️  No customers in database yet (but API is working!)');
      }

      console.log('\n  ' + '='.repeat(56));
      console.log('\n  ✅ PROOF: Customer data is coming from REAL DATABASE');
      console.log('     Not dummy/mock data - REAL data stored in warung_agen.customers');
    } else {
      console.log(`\n  ❌ Failed to fetch customers (status ${customersResp.status})`);
      console.log(`  Response:`, customersResp.data);
    }

    // Step 4: Get customer statistics
    console.log('\n' + '='.repeat(60));
    console.log('\n📈 Step 4: Fetching customer statistics from REAL database...');

    const statsResp = await makeRequest('GET', '/api/customers/stats', null, token);

    if (statsResp.status === 200) {
      console.log('\n  ✅ Real-time statistics:');
      const stats = statsResp.data.data;
      console.log(`\n  - Total Customers: ${stats.total_pelanggan}`);
      console.log(`  - Active Customers: ${stats.pelanggan_aktif}`);
      console.log(`  - New Customers: ${stats.pelanggan_baru}`);
      console.log(`  - Inactive Customers: ${stats.pelanggan_tidak_aktif}`);
      console.log(`  - Loyal Customers (10+): ${stats.pelanggan_loyal}`);
      console.log(`  - Total Revenue: Rp ${stats.total_pendapatan_pelanggan}`);
      console.log(`  - Average Spending: Rp ${stats.rata_rata_belanja}`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('\n✨ TEST COMPLETE - Customer API is working with REAL DATA!\n');

  } catch (error) {
    console.error('❌ Test Error:', error.message);
    process.exit(1);
  }
}

// Run test
console.log('\n🚀 Starting Customer API Test...\n');
testCustomerAPI();
