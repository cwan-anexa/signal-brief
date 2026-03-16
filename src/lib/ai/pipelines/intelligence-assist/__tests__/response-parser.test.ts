import { parseIntelligenceResponse } from "../response-parser";

describe("parseIntelligenceResponse", () => {
  // -------------------------------------------------------------------------
  // Full structured response
  // -------------------------------------------------------------------------

  it("should parse a full response with all sections", () => {
    const response = `ANALYSIS:
This is the core analysis text.

IMPLICATIONS:
- First implication
- Second implication
- Third implication

BOTTOM LINE:
This is the bottom line takeaway.

FOLLOW-UPS:
- What are the next steps?
- How does this affect competitors?`;

    const result = parseIntelligenceResponse(response, "instant");

    expect(result.analysis).toBe("This is the core analysis text.");
    expect(result.implications).toEqual([
      "First implication",
      "Second implication",
      "Third implication",
    ]);
    expect(result.bottomLine).toBe("This is the bottom line takeaway.");
    expect(result.followUps).toHaveLength(2);
  });

  // -------------------------------------------------------------------------
  // WEB SOURCES section (deep tier)
  // -------------------------------------------------------------------------

  it("should parse WEB SOURCES section in deep tier", () => {
    const response = `ANALYSIS:
Analysis content here.

BOTTOM LINE:
Bottom line here.

WEB SOURCES:
- [Article Title](https://example.com/article) - Publisher Name
- [Another Article](https://other.com/story) - Another Publisher

FOLLOW-UPS:
- Any questions?`;

    const result = parseIntelligenceResponse(response, "deep");

    expect(result.webSources).toHaveLength(2);
    expect(result.webSources?.[0]).toEqual({
      url: "https://example.com/article",
      title: "Article Title",
      publisher: "Publisher Name",
    });
    expect(result.webSources?.[1]).toEqual({
      url: "https://other.com/story",
      title: "Another Article",
      publisher: "Another Publisher",
    });
  });

  it("should NOT parse WEB SOURCES section in instant tier", () => {
    const response = `ANALYSIS:
Analysis content.

BOTTOM LINE:
Bottom line.

WEB SOURCES:
- [Article](https://example.com) - Publisher`;

    const result = parseIntelligenceResponse(response, "instant");

    expect(result.webSources).toHaveLength(0);
  });

  it("should handle web sources without publisher gracefully", () => {
    const response = `ANALYSIS:
Text.

BOTTOM LINE:
Line.

WEB SOURCES:
- [Title Only](https://example.com)

FOLLOW-UPS:
- Q?`;

    const result = parseIntelligenceResponse(response, "deep");
    expect(result.webSources).toHaveLength(1);
    expect(result.webSources?.[0].title).toBe("Title Only");
    expect(result.webSources?.[0].url).toBe("https://example.com");
  });

  // -------------------------------------------------------------------------
  // Missing sections — fallback behaviour
  // -------------------------------------------------------------------------

  it("should fall back to using the full response as analysis when no structured sections found", () => {
    const rawText =
      "This is just an unstructured paragraph with no section headers.";
    const result = parseIntelligenceResponse(rawText, "instant");
    expect(result.analysis).toBe(rawText);
    expect(result.bottomLine).toBe("See analysis above for details.");
  });

  it("should return empty implications when IMPLICATIONS section is absent", () => {
    const response = `ANALYSIS:
Some analysis.

BOTTOM LINE:
The conclusion.`;

    const result = parseIntelligenceResponse(response, "instant");
    expect(result.implications).toEqual([]);
  });

  it("should return empty followUps when FOLLOW-UPS section is absent", () => {
    const response = `ANALYSIS:
Some analysis.

BOTTOM LINE:
The conclusion.`;

    const result = parseIntelligenceResponse(response, "instant");
    expect(result.followUps).toEqual([]);
  });

  // -------------------------------------------------------------------------
  // Bullet marker stripping
  // -------------------------------------------------------------------------

  it("should strip leading dash bullet markers from implications", () => {
    const response = `ANALYSIS:
Text.

IMPLICATIONS:
- First implication
- Second implication

BOTTOM LINE:
Done.`;

    const result = parseIntelligenceResponse(response, "instant");
    expect(result.implications?.[0]).toBe("First implication");
    expect(result.implications?.[1]).toBe("Second implication");
  });

  it("should strip bullet markers (•) from implications", () => {
    const response = `ANALYSIS:
Text.

IMPLICATIONS:
• Bullet one
• Bullet two

BOTTOM LINE:
Done.`;

    const result = parseIntelligenceResponse(response, "instant");
    expect(result.implications?.[0]).toBe("Bullet one");
    expect(result.implications?.[1]).toBe("Bullet two");
  });

  // -------------------------------------------------------------------------
  // Follow-up context-answerability flags
  // -------------------------------------------------------------------------

  it("should parse follow-ups with [Context] tag as contextAnswerable=true", () => {
    const response = `ANALYSIS:
Text.

BOTTOM LINE:
Done.

FOLLOW-UPS:
- Which hospitals are involved? [Context]
- What are long-term implications?`;

    const result = parseIntelligenceResponse(response, "instant");
    expect(result.followUps?.[0].contextAnswerable).toBe(true);
    expect(result.followUps?.[0].question).toBe(
      "Which hospitals are involved?",
    );
  });

  it("should parse follow-ups with (Context) tag as contextAnswerable=true", () => {
    const response = `ANALYSIS:
Text.

BOTTOM LINE:
Done.

FOLLOW-UPS:
- Which hospitals are involved? (Context)
- What are long-term implications?`;

    const result = parseIntelligenceResponse(response, "instant");
    expect(result.followUps?.[0].contextAnswerable).toBe(true);
  });

  it("should mark follow-ups without [Context] tag as contextAnswerable=false", () => {
    const response = `ANALYSIS:
Text.

BOTTOM LINE:
Done.

FOLLOW-UPS:
- What are the long-term market implications?`;

    const result = parseIntelligenceResponse(response, "instant");
    expect(result.followUps?.[0].contextAnswerable).toBe(false);
  });

  it("should strip the [Context] tag from the question text", () => {
    const response = `ANALYSIS:
Text.

BOTTOM LINE:
Done.

FOLLOW-UPS:
- Which hospitals are involved? [Context]`;

    const result = parseIntelligenceResponse(response, "instant");
    expect(result.followUps?.[0].question).not.toContain("[Context]");
  });

  // -------------------------------------------------------------------------
  // Web source markdown link parsing
  // -------------------------------------------------------------------------

  it("should parse markdown link format [Title](URL) correctly", () => {
    const response = `ANALYSIS:
Text.

BOTTOM LINE:
Done.

WEB SOURCES:
- [OpenAI Blog Post](https://openai.com/blog/gpt4) - OpenAI

FOLLOW-UPS:
- Q?`;

    const result = parseIntelligenceResponse(response, "deep");
    expect(result.webSources?.[0]).toMatchObject({
      title: "OpenAI Blog Post",
      url: "https://openai.com/blog/gpt4",
      publisher: "OpenAI",
    });
  });

  it("should skip web source lines that do not match markdown link format", () => {
    const response = `ANALYSIS:
Text.

BOTTOM LINE:
Done.

WEB SOURCES:
- Not a markdown link
- [Valid Link](https://example.com) - Publisher

FOLLOW-UPS:
- Q?`;

    const result = parseIntelligenceResponse(response, "deep");
    expect(result.webSources).toHaveLength(1);
    expect(result.webSources?.[0].url).toBe("https://example.com");
  });
});
