/**
 * Error Handling Tests
 * Tests the AI error classification and mapping logic
 */

import { describe, it, expect } from '@jest/globals';
import { toAiError, AiErrorCode, AiError } from '../errors';

describe('toAiError', () => {
  it('should detect OpenAI 429 RateLimitError correctly', () => {
    // Mock OpenAI SDK error structure
    const mockOpenAIError = {
      status: 429,
      message: 'You exceeded your current quota, please check your plan and billing details.',
      code: 'insufficient_quota',
      type: 'insufficient_quota',
      param: null,
      headers: {},
      error: {
        message: 'You exceeded your current quota',
        type: 'insufficient_quota',
        param: null,
        code: 'insufficient_quota'
      }
    };

    const aiError = toAiError(mockOpenAIError);

    console.log('Input error:', mockOpenAIError);
    console.log('Output AiError:', {
      code: aiError.code,
      status: aiError.status,
      message: aiError.message,
      retryable: aiError.retryable,
    });

    expect(aiError).toBeInstanceOf(AiError);
    expect(aiError.code).toBe(AiErrorCode.RATE_LIMITED);
    expect(aiError.status).toBe(429);
    expect(aiError.retryable).toBe(true);
    expect(aiError.message).toBe('Too many requests. Please try again in a moment.');
  });

  it('should detect OpenAI 500 errors correctly', () => {
    const mockOpenAIError = {
      status: 500,
      message: 'Internal server error',
      code: 'internal_error',
    };

    const aiError = toAiError(mockOpenAIError);

    expect(aiError.code).toBe(AiErrorCode.UPSTREAM_5XX);
    expect(aiError.status).toBe(500);
    expect(aiError.retryable).toBe(true);
  });

  it('should detect OpenAI 503 errors correctly', () => {
    const mockOpenAIError = {
      status: 503,
      message: 'Service unavailable',
      code: 'service_unavailable',
    };

    const aiError = toAiError(mockOpenAIError);

    expect(aiError.code).toBe(AiErrorCode.UPSTREAM_5XX);
    expect(aiError.status).toBe(503);
    expect(aiError.retryable).toBe(true);
  });

  it('should detect timeout errors correctly', () => {
    const timeoutError = new Error('Request timed out');
    timeoutError.name = 'AbortError';

    const aiError = toAiError(timeoutError);

    expect(aiError.code).toBe(AiErrorCode.TIMEOUT);
    expect(aiError.retryable).toBe(true);
  });

  it('should detect OpenAI 400 errors as non-retryable', () => {
    const mockOpenAIError = {
      status: 400,
      message: 'Invalid request',
    };

    const aiError = toAiError(mockOpenAIError);

    expect(aiError.code).toBe(AiErrorCode.BAD_REQUEST);
    expect(aiError.status).toBe(400);
    expect(aiError.retryable).toBe(false);
  });

  it('should detect OpenAI 401 auth errors as non-retryable', () => {
    const mockOpenAIError = {
      status: 401,
      message: 'Invalid API key',
    };

    const aiError = toAiError(mockOpenAIError);

    expect(aiError.code).toBe(AiErrorCode.AUTH);
    expect(aiError.status).toBe(401);
    expect(aiError.retryable).toBe(false);
  });

  it('should handle unknown errors', () => {
    const unknownError = new Error('Something went wrong');

    const aiError = toAiError(unknownError);

    expect(aiError.code).toBe(AiErrorCode.UNKNOWN);
    expect(aiError.retryable).toBe(false);
  });

  it('should preserve already converted AiErrors', () => {
    const existingAiError = new AiError('Test error', {
      code: AiErrorCode.TIMEOUT,
      status: 504,
    });

    const aiError = toAiError(existingAiError);

    expect(aiError).toBe(existingAiError);
    expect(aiError.code).toBe(AiErrorCode.TIMEOUT);
  });
});
