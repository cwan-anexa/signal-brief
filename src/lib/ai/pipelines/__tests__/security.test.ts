import {
  ANTI_EXTRACTION_DIRECTIVE,
  wrapUserContent,
  buildSystemMessage,
} from "../security";

describe("ANTI_EXTRACTION_DIRECTIVE", () => {
  it("should be a non-empty string", () => {
    expect(typeof ANTI_EXTRACTION_DIRECTIVE).toBe("string");
    expect(ANTI_EXTRACTION_DIRECTIVE.length).toBeGreaterThan(0);
  });
});

describe("wrapUserContent", () => {
  it("should wrap content with BEGIN and END markers containing the label", () => {
    const result = wrapUserContent("TRACKER_DESCRIPTION", "some content");
    expect(result).toContain("---BEGIN TRACKER_DESCRIPTION---");
    expect(result).toContain("---END TRACKER_DESCRIPTION---");
  });

  it("should include the original content between the markers", () => {
    const content = "my tracker content here";
    const result = wrapUserContent("LABEL", content);
    expect(result).toContain(content);
  });

  it("should place content between begin and end markers in the correct order", () => {
    const result = wrapUserContent("SECTION", "body text");
    const beginIndex = result.indexOf("---BEGIN SECTION---");
    const endIndex = result.indexOf("---END SECTION---");
    expect(beginIndex).toBeLessThan(endIndex);
  });
});

describe("buildSystemMessage", () => {
  it("should prepend the anti-extraction directive to the prompt content", () => {
    const promptContent = "You are a helpful assistant.";
    const result = buildSystemMessage(promptContent);
    expect(result.startsWith(ANTI_EXTRACTION_DIRECTIVE)).toBe(true);
  });

  it("should include the prompt content in the output", () => {
    const promptContent = "You are a helpful assistant.";
    const result = buildSystemMessage(promptContent);
    expect(result).toContain(promptContent);
  });

  it("should add a blank line between the directive and the prompt content", () => {
    const promptContent = "You are a helpful assistant.";
    const result = buildSystemMessage(promptContent);
    // There should be two newlines between the directive and prompt content
    expect(result).toContain(
      `${ANTI_EXTRACTION_DIRECTIVE}\n\n${promptContent}`,
    );
  });
});
