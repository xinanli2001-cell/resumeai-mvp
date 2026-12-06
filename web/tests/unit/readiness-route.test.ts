import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "../../src/app/api/ready/route";

const { config, findFirst } = vi.hoisted(() => ({ config: vi.fn(), findFirst: vi.fn() }));
vi.mock("../../src/lib/config/env", () => ({ env: config }));
vi.mock("../../src/lib/db", () => ({ db: { user: { findFirst } } }));

beforeEach(() => vi.resetAllMocks());

it("accepts a migrated database with no users", async () => {
  findFirst.mockResolvedValue(null);
  const response = await GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ready" });
  expect(findFirst).toHaveBeenCalled();
});

it("withholds database errors from the public response", async () => {
  findFirst.mockRejectedValue(new Error("private database hostname"));
  const response = await GET();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "unavailable" });
});

it("rejects invalid runtime configuration", async () => {
  config.mockImplementation(() => { throw new Error("missing secret"); });
  expect((await GET()).status).toBe(503);
});
