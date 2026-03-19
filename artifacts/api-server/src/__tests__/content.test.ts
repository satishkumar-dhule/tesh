import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createServer, type Server } from "http";
import { AddressInfo } from "net";
import app from "../app";

vi.mock("../db/sqlite", () => ({
  getDb: vi.fn(() => ({
    prepare: vi.fn(() => ({
      all: vi.fn(() => []),
    })),
  })),
  saveUserProgress: vi.fn(),
  getUserProgress: vi.fn(() => []),
}));

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  return new Promise<void>((resolve) => {
    server = createServer(app);
    server.listen(0, () => {
      const { port } = server.address() as AddressInfo;
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

afterAll((done) => {
  server.close(done);
});

describe("Content API Routes", () => {
  describe("GET /api/content", () => {
    it("should return 200 with empty data when no content exists", async () => {
      const response = await fetch(`${baseUrl}/api/content`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ok).toBe(true);
      expect(data.data).toEqual({});
      expect(data.total).toBe(0);
    });

    it("should return proper JSON content type", async () => {
      const response = await fetch(`${baseUrl}/api/content`);

      expect(response.headers.get("content-type")).toMatch(/application\/json/);
    });
  });

  describe("GET /api/content/:type", () => {
    it("should return 200 for valid content type", async () => {
      const response = await fetch(`${baseUrl}/api/content/question`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ok).toBe(true);
      expect(data.data).toEqual([]);
    });

    it("should filter by channelId when provided", async () => {
      const response = await fetch(
        `${baseUrl}/api/content/question?channelId=javascript`,
      );
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ok).toBe(true);
    });
  });

  describe("GET /api/content/stats", () => {
    it("should return 200 with stats", async () => {
      const response = await fetch(`${baseUrl}/api/content/stats`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ok).toBe(true);
      expect(data.stats).toEqual([]);
    });
  });
});
