import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest/presets/default",
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: ".",
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.spec.ts"],
  moduleNameMapper: {
    "^@gym-platform/types$": "<rootDir>/../../packages/types/src/index.ts",
    "^@gym-platform/db$": "<rootDir>/tests/shims/gym-platform-db.ts",
  },
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        tsconfig: "<rootDir>/tsconfig.spec.json",
      },
    ],
  },
  collectCoverageFrom: ["src/**/*.ts"],
  coverageDirectory: "./coverage",
};

export default config;
