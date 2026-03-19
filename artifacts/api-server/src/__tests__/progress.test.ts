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

describe("Progress API Routes", () => {
  describe("POST /api/progress", () => {
    it("should return 400 when userId is missing", async () => {
      const response = await fetch(`${baseUrl}/api/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          progressType: "flashcard",
          data: { score: 100 },
        }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.ok).toBe(false);
      expect(data.error).toBe("Missing required fields");
    });

    it("should return 400 when progressType is missing", async () => {
      const response = await fetch(`${baseUrl}/api/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "user123",
          data: { score: 100 },
        }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.ok).toBe(false);
    });

    it("should return 400 when data is missing", async () => {
      const response = await fetch(`${baseUrl}/api/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "user123",
          progressType: "flashcard",
        }),
      });
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.ok).toBe(false);
    });

    it("should return 200 with valid request", async () => {
      const response = await fetch(`${baseUrl}/api/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "user123",
          progressType: "flashcard",
          data: { score: 100, completed: 10 },
        }),
      });
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ok).toBe(true);
    });

    it("should accept all valid progress types", async () => {
      const types = ["flashcard", "exam", "voice", "coding", "qa"];

      for (const progressType of types) {
        const response = await fetch(`${baseUrl}/api/progress`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: "user123",
            progressType,
            data: {},
          }),
        });

        expect(response.status).toBe(200);
      }
    });
  });

  describe("GET /api/progress/:userId", () => {
    it("should return 200 with progress data", async () => {
      const response = await fetch(`${baseUrl}/api/progress/user123`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ok).toBe(true);
      expect(data.data).toEqual([]);
    });

    it("should filter by type when provided", async () => {
      const response = await fetch(
        `${baseUrl}/api/progress/user123?type=flashcard`,
      );
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ok).toBe(true);
    });

    it("should handle special characters in userId", async () => {
      const response = await fetch(`${baseUrl}/api/progress/user%40test`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.ok).toBe(true);
    });
  });
});
