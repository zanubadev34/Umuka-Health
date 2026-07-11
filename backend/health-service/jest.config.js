module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  collectCoverageFrom: ['src/**/*.ts', '!src/index.ts'],
  reporters: [
    'default',
    ['jest-html-reporter', {
      pageTitle: 'Campus Health - Health Service Unit Test Report',
      outputPath: '../../testing/reports/health-service-report.html',
      includeFailureMsg: true,
      includeConsoleLog: true
    }]
  ]
};

