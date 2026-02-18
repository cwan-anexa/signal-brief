export function createMockLogger() {
  return {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  };
}

/**
 * Creates a mock logger AND wires it to the mocked createLogger function.
 * Use after `jest.mock("@/lib/logging/logger")` at file top.
 */
export function wireLoggerMock(mockedCreateLogger: jest.Mock) {
  const logger = createMockLogger();
  mockedCreateLogger.mockReturnValue(logger);
  return logger;
}
