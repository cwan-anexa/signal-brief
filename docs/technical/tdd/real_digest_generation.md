Real Digest Generation Implementation                                                                            
                                                                                                                                         
  What We Built                                                                                                                          
                                                                                                                                         
  We implemented production-ready AI digest generation that replaces mock data with real, up-to-date news from the web. Here's how each  
  piece fits together:                                                                                                                   
                                                                                                                                         
  1. Core Module: generate-digest.ts                                                                                                     
                                                                                                                                         
  Purpose: Orchestrates the AI call with web search and structured output.                                                               
                                                                                                                                         
  Key Learning Concepts:                                                                                                                 
                                                                                                                                         
  A. Responses API vs Completions API                                                                                                    
                                                                                                                                         
  // OLD Way (Completions API):                                                                                                          
  const completion = await openai.chat.completions.create({...});                                                                        
  const content = JSON.parse(completion.choices[0].message.content);                                                                     
                                                                                                                                         
  // NEW Way (Responses API):                                                                                                            
  const response = await openai.responses.parse({...});                                                                                  
  const content = response.output_parsed; // Already typed!                                                                              
                                                                                                                                         
  Why Responses API?                                                                                                                     
  - Built-in tools: Web search, file search, code interpreter (no manual orchestration)                                                  
  - Automatic type safety: zodTextFormat gives you typed outputs directly                                                                
  - Simplified workflow: One call replaces multiple round-trips                                                                          
                                                                                                                                         
  B. Web Search Tool                                                                                                                     
                                                                                                                                         
  tools: [{ type: "web_search" }]                                                                                                        
                                                                                                                                         
  What this does:                                                                                                                        
  - Model automatically searches the web when it needs current information                                                               
  - Returns grounded, cited results (not just training data)                                                                             
  - Sources include URLs, publishers, and publication dates                                                                              
                                                                                                                                         
  Why it matters: News digests need real-time data. Without web search, the model is limited to its training cutoff (January 2025 for    
  GPT-4o). With web search, it can find breaking news from today.                                                                        
                                                                                                                                         
  C. Structured Output with Zod                                                                                                          
                                                                                                                                         
  import { zodTextFormat } from "openai/helpers/zod";                                                                                    
                                                                                                                                         
  const response = await openai.responses.parse({                                                                                        
    text: { format: zodTextFormat(DigestOutputSchema, "digest") },                                                                       
  });                                                                                                                                    
                                                                                                                                         
  What zodTextFormat does:                                                                                                               
  1. Converts your Zod schema → JSON Schema (OpenAI's format)                                                                            
  2. Sends schema to model as a constraint                                                                                               
  3. Model must follow schema (enforced by OpenAI)                                                                                       
  4. Response is parsed and validated automatically                                                                                      
                                                                                                                                         
  Why this is powerful:                                                                                                                  
  - No parsing logic needed: You get typed objects, not JSON strings                                                                     
  - Guaranteed structure: Model can't return invalid data                                                                                
  - Type safety: TypeScript knows the exact shape at compile time                                                                        
                                                                                                                                         
  Contract-First Development:                                                                                                            
  DigestResponseSchema (Zod)                                                                                                             
        ↓                                                                                                                                
  DigestOutputSchema (aligned subset)                                                                                                    
        ↓                                                                                                                                
  zodTextFormat → JSON Schema                                                                                                            
        ↓                                                                                                                                
  OpenAI API (enforces schema)                                                                                                           
        ↓                                                                                                                                
  response.output_parsed (validated & typed)                                                                                             
                                                                                                                                         
  2. Deterministic ID Generation                                                                                                         
                                                                                                                                         
  function generateDigestId(topics: string[], country: string, timeframe: string) {                                                      
    const key = `${sortedTopics.join("|")}:${country}:${timeframe}`;                                                                     
    return `digest_${hash(key).slice(0, 12)}`;                                                                                           
  }                                                                                                                                      
                                                                                                                                         
  Why deterministic IDs?                                                                                                                 
  - Caching: Same request → same ID → cache hit                                                                                          
  - Deep linking: /story/{id} URLs work across sessions                                                                                  
  - Idempotency: Multiple requests with same params produce consistent results                                                           
                                                                                                                                         
  Learning: In stateless APIs, deterministic IDs enable powerful patterns without database state.                                        
                                                                                                                                         
  3. Graceful Fallback Pattern                                                                                                           
                                                                                                                                         
  const useRealAI = !!serverEnv.OPENAI_API_KEY;                                                                                          
                                                                                                                                         
  if (useRealAI) {                                                                                                                       
    digestResponse = await generateDigest({...});                                                                                        
  } else {                                                                                                                               
    digestResponse = generateMockDigest({...});                                                                                          
  }                                                                                                                                      
                                                                                                                                         
  Why this matters:                                                                                                                      
  - Dev experience: Developers without API keys can still run the app                                                                    
  - Testing: Tests don't require paid API access                                                                                         
  - Resilience: System degrades gracefully on API failures                                                                               
                                                                                                                                         
  Production Pattern: Always have a fallback for external dependencies.                                                                  
                                                                                                                                         
  4. Schema Alignment Strategy                                                                                                           
                                                                                                                                         
  The Challenge: Two schemas must match perfectly:                                                                                       
  1. JSON Schema (sent to OpenAI)                                                                                                        
  2. Zod Schema (runtime validation)                                                                                                     
                                                                                                                                         
  Our Solution:                                                                                                                          
  // 1. Define Zod schema for AI output (subset of DigestResponse)                                                                       
  const DigestOutputSchema = z.object({...});                                                                                            
                                                                                                                                         
  // 2. Send to OpenAI via zodTextFormat                                                                                                 
  zodTextFormat(DigestOutputSchema, "digest")                                                                                            
                                                                                                                                         
  // 3. Build full DigestResponse from parsed output                                                                                     
  const digestResponse: DigestResponse = {                                                                                               
    ...parsedOutput,                                                                                                                     
    id: generateDigestId(...),                                                                                                           
    generatedAt: new Date().toISOString(),                                                                                               
  };                                                                                                                                     
                                                                                                                                         
  // 4. Validate against contract                                                                                                        
  DigestResponseSchema.parse(digestResponse);                                                                                            
                                                                                                                                         
  Why this works:                                                                                                                        
  - Model generates core content (stories, summaries, sources)                                                                           
  - Application adds metadata (IDs, timestamps, caching keys)                                                                            
  - Final validation ensures contract compliance                                                                                         
                                                                                                                                         
  5. Error Handling & Observability                                                                                                      
                                                                                                                                         
  try {                                                                                                                                  
    const response = await openai.responses.parse({...});                                                                                
    log.info({ duration, storyCount }, "digest_generation_succeeded");                                                                   
    return validated;                                                                                                                    
  } catch (error) {                                                                                                                      
    log.error(error, { duration, topics }, "digest_generation_failed");                                                                  
    throw error;                                                                                                                         
  }                                                                                                                                      
                                                                                                                                         
  Production Patterns:                                                                                                                   
  - Structured logging: Every log is JSON (easy to query in log aggregators)                                                             
  - Timing metrics: Track performance (detect slow calls)                                                                                
  - Context propagation: requestId traces a request end-to-end                                                                           
  - Error details: Stack traces + context for debugging                                                                                  
                                                                                                                                         
  ---                                                                                                                                    
  🔑 Key Takeaways                                                                                                                       
                                                                                                                                         
  1. Responses API simplifies agent workflows: Built-in tools + typed outputs = less boilerplate                                         
  2. Web search enables real-time data: Move beyond training cutoffs for current information                                             
  3. Structured outputs enforce contracts: Model can't violate your API schema                                                           
  4. Deterministic IDs enable stateless patterns: Caching, deep linking, idempotency without a database                                  
  5. Graceful degradation is essential: Always have fallbacks for external dependencies                                                  
  6. Schema alignment is critical: OpenAI schema ↔ Zod schema must match exactly                                                         
                                                                                                                                         
  ---                                                                                                                                    
  📚 Further Learning                                                                                                                    
                                                                                                                                         
  Concepts to explore next:                                                                                                              
  - Prompt engineering: How prompt structure affects output quality                                                                      
  - Caching strategies: When to cache AI outputs (cost vs freshness trade-offs)                                                          
  - Rate limiting: Handling OpenAI API limits in production                                                                              
  - Streaming responses: For real-time UX (show stories as they're generated)                                                            
                                                                                                                                         
  Sources:                                                                                                                               
  - https://platform.openai.com/docs/guides/tools-web-search                                                                             
  - https://platform.openai.com/docs/guides/migrate-to-responses                                                                         
  - https://cookbook.openai.com/examples/responses_api/responses_example       