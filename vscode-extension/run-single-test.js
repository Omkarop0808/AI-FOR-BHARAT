const { execSync } = require('child_process');

try {
  console.log('Running functionNameInAPIContext tests...');
  execSync('npx jest src/test/functionNameInAPIContext.test.ts --verbose --no-coverage', {
    stdio: 'inherit',
    cwd: __dirname
  });
  console.log('Tests completed successfully!');
} catch (error) {
  console.error('Tests failed:', error.message);
  process.exit(1);
}
