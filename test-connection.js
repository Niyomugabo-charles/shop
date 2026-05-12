const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/health',
  method: 'GET',
  timeout: 5000
};

const req = http.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('Response:', data);
    console.log('\n✅ Server is responding correctly');
  });
});

req.on('error', (err) => {
  console.error('❌ Connection error:', err.message);
  console.log('\n⚠️  Server might not be running or crashed.');
  console.log('   Please start the server with: npm start');
});

req.on('timeout', () => {
  console.error('❌ Request timeout');
  req.destroy();
});

req.end();
