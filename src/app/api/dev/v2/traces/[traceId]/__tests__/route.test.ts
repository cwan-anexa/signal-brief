import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { NextRequest } from "next/server";

// Mock env before importing route
jest.mock("@/lib/env", () => ({
  serverEnv: {
    NODE_ENV: "development",
  },
}));

jest.mock("@/lib/logging/logger", () => ({
  createLogger: jest.fn(() => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  })),
}));

// Mock fs/promises so we don't touch the real filesystem
jest.mock("fs/promises");

// @clerk/nextjs/server is mocked globally in jest.setup.ts
import { auth } from "@clerk/nextjs/server";
import { GET } from "../route";
import { serverEnv } from "@/lib/env";
import { createMockAuth } from "@/test-utils";
import * as fsp from "fs/promises";

const mockAuth = jest.mocked(auth);
const mockReaddir = jest.mocked(fsp.readdir);
const mockReadFile = jest.mocked(fsp.readFile);

function makeDirent(name: string, isDir: boolean) {
  return {
    name,
    isDirectory: () => isDir,
    isFile: () => !isDir,
  } as unknown as import("fs").Dirent;
}

function makeRequest(traceId: string) {
  return new NextRequest(`http://localhost:3000/api/dev/v2/traces/${traceId}`, {
    method: "GET",
  });
}

async function callRoute(traceId: string) {
  return GET(makeRequest(traceId), {
    params: Promise.resolve({ traceId }),
  });
}

describe("GET /api/dev/v2/traces/[traceId]", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuth.mockResolvedValue(
      createMockAuth({ userId: "user-123" }) as Awaited<
        ReturnType<typeof auth>
      >,
    );
    jest.mocked(serverEnv).NODE_ENV = "development";
  });

  describe("production guard", () => {
    it("should return 404 in production", async () => {
      jest.mocked(serverEnv).NODE_ENV = "production";

      const response = await callRoute("playground-1234567890");

      expect(response.status).toBe(404);
    });
  });

  describe("auth guard", () => {
    it("should return 401 when unauthenticated", async () => {
      mockAuth.mockResolvedValue(
        createMockAuth({ userId: null }) as Awaited<ReturnType<typeof auth>>,
      );

      const response = await callRoute("playground-1234567890");
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.success).toBe(false);
    });
  });

  describe("traceId validation", () => {
    it("should return 400 for path-traversal traceId (../etc)", async () => {
      const response = await callRoute("../etc");
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
    });

    it("should return 400 for non-playground prefix (runtime-123)", async () => {
      const response = await callRoute("runtime-123");
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
    });

    it("should return 400 for traceId with no timestamp suffix (playground-abc)", async () => {
      const response = await callRoute("playground-abc");
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.code).toBe("BAD_REQUEST");
    });
  });

  describe("happy path", () => {
    it("should return 200 with stages array when trace dir exists with two stages", async () => {
      const traceId = "playground-1234567890";

      // readdir for stage entries
      mockReaddir.mockResolvedValue([
        makeDirent("evidence_pack", true),
        makeDirent("developments_core", true),
      ]);

      // Use path-based mock to avoid Promise.all interleaving issues
      mockReadFile.mockImplementation(async (filePath) => {
        const p = filePath as string;
        if (p.endsWith("evidence_pack/request.json"))
          return '{"prompt":"sys"}' as unknown as Buffer;
        if (p.endsWith("evidence_pack/response.json"))
          return '{"output":"facts"}' as unknown as Buffer;
        if (p.endsWith("developments_core/request.json"))
          return '{"prompt":"dev"}' as unknown as Buffer;
        if (p.endsWith("developments_core/response.json"))
          return '{"output":"devs"}' as unknown as Buffer;
        throw Object.assign(new Error("ENOENT"), { code: "ENOENT" });
      });

      const response = await callRoute(traceId);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.traceId).toBe(traceId);
      expect(data.stages).toHaveLength(2);

      const ep = data.stages.find(
        (s: { name: string }) => s.name === "evidence_pack",
      );
      const dc = data.stages.find(
        (s: { name: string }) => s.name === "developments_core",
      );

      expect(ep).toMatchObject({
        name: "evidence_pack",
        request: { prompt: "sys" },
        response: { output: "facts" },
      });
      expect(dc).toMatchObject({
        name: "developments_core",
        request: { prompt: "dev" },
        response: { output: "devs" },
      });
    });

    it("should return null for missing request/response files (defensive)", async () => {
      const traceId = "playground-1234567890";

      mockReaddir.mockResolvedValue([makeDirent("evidence_pack", true)]);

      // Both files throw ENOENT
      const notFound = Object.assign(new Error("ENOENT"), { code: "ENOENT" });
      mockReadFile.mockRejectedValue(notFound);

      const response = await callRoute(traceId);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.stages[0]).toMatchObject({
        name: "evidence_pack",
        request: null,
        response: null,
      });
    });
  });

  describe("trace not found", () => {
    it("should return 404 when trace directory does not exist", async () => {
      const notFound = Object.assign(new Error("ENOENT"), { code: "ENOENT" });
      mockReaddir.mockRejectedValue(notFound);

      const response = await callRoute("playground-9999999999");
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.success).toBe(false);
      expect(data.code).toBe("NOT_FOUND");
    });
  });
});
