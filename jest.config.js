const isUnit = process.argv.some(arg => arg.includes('unit'));
const isIntegration = process.argv.some(arg => arg.includes('integration'));
const reportName = isUnit ? 'unit-test-report' : (isIntegration ? 'integration-test-report' : 'test-report');
const reportTitle = isUnit ? 'Campus Health - Unit Test Report' : (isIntegration ? 'Campus Health - Integration Test Report' : 'Campus Health - Test Report');

module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/testing/**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true
      }
    }]
  },
  collectCoverageFrom: [
    'backend/auth-service/src/app.ts',
    'backend/auth-service/src/utils/**/*.ts',
    'backend/health-service/src/app.ts',
    'backend/notification-service/src/app.ts',
    'backend/api-gateway/src/index.ts',
  ],
  coverageThreshold: {
    global: {
      statements: 70,
      branches: 70,
      functions: 70,
      lines: 70,
    },
  },
  coverageDirectory: 'testing/reports/coverage',
  moduleFileExtensions: ['ts', 'js', 'json', 'node'],
  reporters: [
    'default',
    ['jest-html-reporter', {
      pageTitle: reportTitle,
      outputPath: `testing/reports/${reportName}.html`,
      includeFailureMsg: true,
      includeConsoleLog: true
    }]
  ]
};

