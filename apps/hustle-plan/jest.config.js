module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/__tests__'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@react-native-async-storage/async-storage$': '@react-native-async-storage/async-storage/jest/async-storage-mock',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { rootDir: '.', types: ['jest', 'node'], strict: true, esModuleInterop: true, isolatedModules: true, jsx: 'react' } }],
  },
};
