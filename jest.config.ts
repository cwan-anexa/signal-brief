import type { Config } from "jest";

const config: Config = {
  // Use ts-jest preset for TypeScript support
  preset: "ts-jest",

  // Test environment (jsdom for browser APIs, node for server-side code)
  testEnvironment: "node",

  // Root directory for tests
  roots: ["<rootDir>/src", "<rootDir>/scripts"],

  // Test file patterns
  testMatch: [
    "**/__tests__/**/*.+(ts|tsx|js)",
    "**/?(*.)+(spec|test).+(ts|tsx|js)",
  ],

  // Skip fixture barrel files and fixture JSON under __tests__/fixtures/ —
  // they are test data, not test suites, and Jest will otherwise complain
  // that they "must contain at least one test".
  testPathIgnorePatterns: ["/node_modules/", "/__tests__/fixtures/"],

  // Module path aliases (must match tsconfig.json paths)
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^server-only$": "<rootDir>/src/__mocks__/server-only.ts",
  },

  // Transform files with ts-jest
  transform: {
    "^.+\\.(ts|tsx)$": [
      "ts-jest",
      {
        tsconfig: {
          jsx: "react-jsx",
        },
      },
    ],
  },

  // Transform ES modules from node_modules
  transformIgnorePatterns: [
    "node_modules/(?!(nanoid|@clerk|@inngest|inngest|uncrypto|@upstash)/)",
  ],

  // Coverage configuration (optional)
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/**/*.stories.{ts,tsx}",
    "!src/**/__tests__/**",
  ],

  // Setup files for DOM matchers
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],

  // Clear mocks between tests
  clearMocks: true,

  // Verbose output
  verbose: true,
};

export default config;
