  🎓 Implementation Coaching Session                                                                                                     
                                                                                                                                         
  Let me break down the key concepts and architectural decisions in this implementation.                                                 
                                                                                                                                         
  1. Configuration Pattern - Single Source of Truth                                                                                      
                                                                                                                                         
  // src/lib/ai/config.ts                                                                                                                
  export const AI_MODEL = "gpt-4o";                                                                                                      
  export const AI_MAX_OUTPUT_TOKENS = 4000;                                                                                              
                                                                                                                                         
  Why this matters:                                                                                                                      
  - Centralization: All AI configs live in one place, making tuning easy                                                                 
  - Cost visibility: When you need to reduce costs, you change one number                                                                
  - Environment-specific: Later you can load from env vars (process.env.AI_MAX_TOKENS || 4000)                                           
  - Testing: Mock configs easily in tests                                                                                                
                                                                                                                                         
  Real-world pattern: This is how professional SaaS apps manage feature flags, limits, and API configs.                                  
                                                                                                                                         
  ---                                                                                                                                    
  2. Token Budgeting - Cost Control First                                                                                                
                                                                                                                                         
  max_output_tokens: AI_MAX_OUTPUT_TOKENS,  // 4000 tokens                                                                               
                                                                                                                                         
  Key concept: Output tokens are what you pay for                                                                                        
  - Input tokens (your prompt) are cheaper                                                                                               
  - Output tokens (AI response) are where costs add up                                                                                   
  - max_output_tokens is a hard ceiling - API will stop generating at this limit                                                         
                                                                                                                                         
  Cost calculation:                                                                                                                      
  5 stories × 8 bullets × 50 tokens = 2000 tokens                                                                                        
  + metadata/formatting = ~2500 tokens                                                                                                   
  + 60% safety margin = 4000 tokens ✓                                                                                                    
                                                                                                                                         
  What you're preventing:                                                                                                                
  - Runaway generation (AI keeps writing forever)                                                                                        
  - Malicious prompts that say "write 10,000 words"                                                                                      
  - Bugs in your prompt that cause excessive output                                                                                      
                                                                                                                                         
  ---                                                                                                                                    
  3. Token Tracking - Observability                                                                                                      
                                                                                                                                         
  log.info({                                                                                                                             
    inputTokens: usage.input_tokens,                                                                                                     
    outputTokens: usage.output_tokens,                                                                                                   
    totalTokens: usage.total_tokens,                                                                                                     
    requestId,                                                                                                                           
  }, "token_usage");                                                                                                                     
                                                                                                                                         
  Why log separately?                                                                                                                    
  - Cost monitoring: Aggregate logs to track daily/monthly costs                                                                         
  - Anomaly detection: Alert when outputTokens > 3500 (approaching limit)                                                                
  - Prompt optimization: Track if input tokens are growing (prompt too verbose)                                                          
                                                                                                                                         
  Production evolution:                                                                                                                  
  1. Now: Log tokens for visibility                                                                                                      
  2. Later: Send to monitoring (Datadog, CloudWatch)                                                                                     
  3. Eventually: Budget enforcement (if (monthlyTokens > BUDGET) throw)                                                                  
                                                                                                                                         
  ---                                                                                                                                    
  4. Error Taxonomy - Know Your Failures                                                                                                 
                                                                                                                                         
  enum AiErrorCode {                                                                                                                     
    RATE_LIMITED = "RATE_LIMITED",  // 429 - too many requests                                                                           
    TIMEOUT = "TIMEOUT",             // request took too long                                                                            
    UPSTREAM_5XX = "UPSTREAM_5XX",   // OpenAI is down                                                                                   
    BAD_REQUEST = "BAD_REQUEST",     // 400 - your prompt is invalid                                                                     
    AUTH = "AUTH",                   // 401/403 - API key issue                                                                          
    UNKNOWN = "UNKNOWN",             // ???                                                                                              
  }                                                                                                                                      
                                                                                                                                         
  Key insight: Errors have different "retry policies"                                                                                    
  ┌────────────────────┬────────────┬──────────────────────────────┐                                                                     
  │     Error Type     │ Retryable? │         User Action          │                                                                     
  ├────────────────────┼────────────┼──────────────────────────────┤                                                                     
  │ RATE_LIMITED (429) │ ✅ Yes     │ Wait and retry automatically │                                                                     
  ├────────────────────┼────────────┼──────────────────────────────┤                                                                     
  │ TIMEOUT            │ ✅ Yes     │ Network hiccup, try again    │                                                                     
  ├────────────────────┼────────────┼──────────────────────────────┤                                                                     
  │ UPSTREAM_5XX       │ ✅ Yes     │ OpenAI is recovering, retry  │                                                                     
  ├────────────────────┼────────────┼──────────────────────────────┤                                                                     
  │ BAD_REQUEST (400)  │ ❌ No      │ Your code is broken, fix it  │                                                                     
  ├────────────────────┼────────────┼──────────────────────────────┤                                                                     
  │ AUTH (401/403)     │ ❌ No      │ API key invalid, fix config  │                                                                     
  └────────────────────┴────────────┴──────────────────────────────┘                                                                     
  Why this matters:                                                                                                                      
  - Retrying a 400 error wastes money (will always fail)                                                                                 
  - Not retrying a 503 error wastes user time (would have succeeded)                                                                     
                                                                                                                                         
  ---                                                                                                                                    
  5. Exponential Backoff - Don't Hammer the API                                                                                          
                                                                                                                                         
  function calculateBackoff(attempt: number, baseDelay: number): number {                                                                
    const exponentialDelay = baseDelay * Math.pow(2, attempt);                                                                           
    const jitter = Math.random() * exponentialDelay * 0.2;  // 20% randomness                                                            
    return Math.floor(exponentialDelay + jitter);                                                                                        
  }                                                                                                                                      
                                                                                                                                         
  Backoff progression:                                                                                                                   
  Attempt 0: 250ms  + jitter (0-50ms)   = 250-300ms                                                                                      
  Attempt 1: 500ms  + jitter (0-100ms)  = 500-600ms                                                                                      
  Attempt 2: 1000ms + jitter (0-200ms) = 1000-1200ms                                                                                     
                                                                                                                                         
  Why exponential (not fixed)?                                                                                                           
  - Fixed delay (always 500ms): If OpenAI is overloaded, everyone retries at same time → thundering herd                                 
  - Exponential delay: Gives the system time to recover, spreads out retry load                                                          
                                                                                                                                         
  Why jitter (randomness)?                                                                                                               
  - If 1000 clients get rate-limited at the same time, they'd all retry at exactly 250ms later                                           
  - Jitter spreads retries across 250-300ms window → smoother load                                                                       
                                                                                                                                         
  Industry standard: AWS SDK, Stripe SDK, all use this pattern.                                                                          
                                                                                                                                         
  ---                                                                                                                                    
  6. Timeout Pattern - Prevent Hanging                                                                                                   
                                                                                                                                         
  const controller = new AbortController();                                                                                              
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);                                                                     
                                                                                                                                         
  const result = await Promise.race([                                                                                                    
    fn(),  // the API call                                                                                                               
    new Promise<never>((_, reject) => {                                                                                                  
      controller.signal.addEventListener("abort", () => {                                                                                
        reject(new Error("Request timed out"));                                                                                          
      });                                                                                                                                
    }),                                                                                                                                  
  ]);                                                                                                                                    
                                                                                                                                         
  What's happening:                                                                                                                      
  1. Start a timer (60 seconds)                                                                                                          
  2. Race between: API call vs. timeout                                                                                                  
  3. Whichever finishes first wins                                                                                                       
  4. If timeout wins → throw AbortError                                                                                                  
                                                                                                                                         
  Why 60 seconds?                                                                                                                        
  - OpenAI web search takes 10-20 seconds typically                                                                                      
  - 60s gives headroom for complex queries                                                                                               
  - Prevents infinite hangs (network issues, API down)                                                                                   
                                                                                                                                         
  Production refinement: Make timeout configurable per endpoint (web search vs. simple completion).                                      
                                                                                                                                         
  ---                                                                                                                                    
  7. User-Friendly Error Messages                                                                                                        
                                                                                                                                         
  function getUserMessage(code: AiErrorCode): string {                                                                                   
    switch (code) {                                                                                                                      
      case AiErrorCode.RATE_LIMITED:                                                                                                     
        return "Too many requests. Please try again in a moment.";                                                                       
      case AiErrorCode.TIMEOUT:                                                                                                          
        return "Request timed out. Please try again.";                                                                                   
      // ...                                                                                                                             
    }                                                                                                                                    
  }                                                                                                                                      
                                                                                                                                         
  Bad error (technical):                                                                                                                 
  Error: RequestError: 429 Client Error: Too Many Requests for url: https://api.openai.com/v1/responses                                  
    at OpenAI.request (node_modules/openai/core.js:234:15)                                                                               
                                                                                                                                         
  Good error (user-friendly):                                                                                                            
  "Too many requests. Please try again in a moment."                                                                                     
                                                                                                                                         
  Why this matters:                                                                                                                      
  - Users don't know what a 429 is                                                                                                       
  - Error messages are product UX, not just debugging                                                                                    
  - Frontend can display these directly to users                                                                                         
                                                                                                                                         
  ---                                                                                                                                    
  8. Retry Loop - Putting It All Together                                                                                                
                                                                                                                                         
  for (let attempt = 0; attempt < maxAttempts; attempt++) {                                                                              
    try {                                                                                                                                
      // 1. Apply timeout                                                                                                                
      const result = await withTimeout(fn(), timeoutMs);                                                                                 
      return result;  // Success!                                                                                                        
                                                                                                                                         
    } catch (error) {                                                                                                                    
      const aiError = toAiError(error);                                                                                                  
                                                                                                                                         
      // 2. Check if retryable                                                                                                           
      if (!aiError.retryable) {                                                                                                          
        throw aiError;  // Fail fast                                                                                                     
      }                                                                                                                                  
                                                                                                                                         
      // 3. Check if last attempt                                                                                                        
      if (attempt === maxAttempts - 1) {                                                                                                 
        throw aiError;  // No more retries                                                                                               
      }                                                                                                                                  
                                                                                                                                         
      // 4. Wait with exponential backoff                                                                                                
      const delayMs = calculateBackoff(attempt, baseDelay);                                                                              
      await sleep(delayMs);                                                                                                              
    }                                                                                                                                    
  }                                                                                                                                      
                                                                                                                                         
  Flow diagram:                                                                                                                          
  Request → Timeout? → Error → Retryable? → Yes → Wait (backoff) → Retry                                                                 
                                          → No  → Throw immediately                                                                      
                                                                                                                                         
  Logging strategy:                                                                                                                      
  - log.warn() on each attempt (for debugging)                                                                                           
  - log.error() only on final failure (for alerting)                                                                                     
  - Include attempt number and requestId for tracing                                                                                     
                                                                                                                                         
  ---                                                                                                                                    
  9. Defensive Programming - Error Preservation                                                                                          
                                                                                                                                         
  export class AiError extends Error {                                                                                                   
    public readonly cause?: Error;  // Original error                                                                                    
                                                                                                                                         
    constructor(message: string, options: { cause?: Error }) {                                                                           
      super(message);                                                                                                                    
      this.cause = options.cause;  // Preserve stack trace                                                                               
    }                                                                                                                                    
  }                                                                                                                                      
                                                                                                                                         
  Why preserve the original error?                                                                                                       
  - User sees: "Request timed out. Please try again."                                                                                    
  - Logs capture: Full OpenAI SDK error + stack trace                                                                                    
  - Debugging: You can trace back to the root cause                                                                                      
                                                                                                                                         
  Best practice: Always wrap errors, never swallow them.                                                                                 
                                                                                                                                         
  ---                                                                                                                                    
  📊 Testing Strategy (What to Verify)                                                                                                   
                                                                                                                                         
  1. Happy path: Generate digest, check logs for token_usage                                                                             
  2. Timeout: Set AI_TIMEOUT_MS = 100 (tiny), verify timeout error + retries                                                             
  3. Rate limit: If you hit 429, verify 3 retry attempts with backoff                                                                    
  4. Non-retryable: Temporarily use wrong API key, verify immediate failure (no retries)                                                 
                                                                                                                                         
  ---                                                                                                                                    
  🚀 Production Evolution Path                                                                                                           
                                                                                                                                         
  Current (MVP):                                                                                                                         
  - Fixed limits (4000 tokens)                                                                                                           
  - Simple logging                                                                                                                       
  - 3 retries with exponential backoff                                                                                                   
                                                                                                                                         
  Next steps:                                                                                                                            
  1. Cost tracking: Sum token logs → daily cost dashboard                                                                                
  2. Dynamic limits: Different max_output_tokens per user tier (free vs. pro)                                                            
  3. Circuit breaker: If OpenAI is down, stop retrying for 5 minutes                                                                     
  4. Caching: Cache by (topics, locale, timeframe) to reduce API calls                                                                   
                                                                                                                                         
  ---                                                                                                                                    
  🎯 Key Takeaways                                                                                                                       
                                                                                                                                         
  1. Config centralization = Easy tuning + environment flexibility                                                                       
  2. Token budgeting = Cost control from day one                                                                                         
  3. Error taxonomy = Smart retry decisions (not all errors are equal)                                                                   
  4. Exponential backoff + jitter = Industry-standard reliability pattern                                                                
  5. User-friendly errors = Product UX, not just debugging                                                                               
  6. Logging with context = Observability for debugging + monitoring                                                                     
                                                                                                                                         
  This is production-grade error handling used by Stripe, AWS, Shopify, and every major SaaS.