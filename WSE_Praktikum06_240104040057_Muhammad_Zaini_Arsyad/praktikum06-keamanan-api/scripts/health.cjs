fetch('https://localhost:3443/health').then(async res => {
  console.log('GET /health',res.status,await res.text());
  if (!res.ok) process.exitCode = 1;
});
