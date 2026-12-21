import {
  describe,
  test,
  expect,
  jest,
  beforeEach,
  afterEach,
} from "@jest/globals";
import { HttpsError } from "firebase-functions/https";
import * as logger from "firebase-functions/logger";
import igdb from "igdb-api-node";
import {
  createIgdbClient,
  createImageUrl,
  resolveReleaseDate,
  standardGameFields,
} from "./igdb";

jest.mock("firebase-functions/logger", () => ({
  error: jest.fn(),
}));

jest.mock("igdb-api-node", () => ({
  __esModule: true,
  default: jest.fn(),
}));

describe("igdb service", () => {
  const originalClientId = process.env.IGDB_CLIENT_ID;
  const originalClientSecret = process.env.IGDB_CLIENT_SECRET;
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.IGDB_CLIENT_ID = "test-client-id";
    process.env.IGDB_CLIENT_SECRET = "test-client-secret";
  });

  afterEach(() => {
    if (originalClientId === undefined) {
      delete process.env.IGDB_CLIENT_ID;
    } else {
      process.env.IGDB_CLIENT_ID = originalClientId;
    }

    if (originalClientSecret === undefined) {
      delete process.env.IGDB_CLIENT_SECRET;
    } else {
      process.env.IGDB_CLIENT_SECRET = originalClientSecret;
    }

    global.fetch = originalFetch;
  });

  describe("createImageUrl", () => {
    test("should return an empty string when imageId is undefined or empty", () => {
      expect(createImageUrl(undefined)).toBe("");
      expect(createImageUrl("")).toBe("");
    });

    test("should return the IGDB big cover URL when imageId is provided", () => {
      expect(createImageUrl("co1234")).toBe(
        "https://images.igdb.com/igdb/image/upload/t_cover_big/co1234.jpg",
      );
    });
  });

  describe("resolveReleaseDate", () => {
    test("should return an empty string when releaseDates is empty", () => {
      expect(resolveReleaseDate([])).toBe("");
    });

    test("should select the earliest release date regardless of array order", () => {
      const laterTimestamp = 1700000000;
      const earlierTimestamp = 1600000000;

      expect(
        resolveReleaseDate([
          { date: laterTimestamp, y: 2023, date_format: 2 },
          { date: earlierTimestamp, y: 2020, date_format: 2 },
        ]),
      ).toBe("2020");

      expect(
        resolveReleaseDate([
          { date: earlierTimestamp, y: 2020, date_format: 2 },
          { date: laterTimestamp, y: 2023, date_format: 2 },
        ]),
      ).toBe("2020");
    });

    test("should return an ISO date string for date_format 0 and 1", () => {
      const timestamp = 1704067200; // 2024-01-01T00:00:00.000Z
      expect(
        resolveReleaseDate([{ date: timestamp, y: 2024, date_format: 0 }]),
      ).toBe("2024-01-01T00:00:00.000Z");
      expect(
        resolveReleaseDate([{ date: timestamp, y: 2024, date_format: 1 }]),
      ).toBe("2024-01-01T00:00:00.000Z");
    });

    test("should return year string for date_format 2", () => {
      expect(
        resolveReleaseDate([{ date: 1704067200, y: 2024, date_format: 2 }]),
      ).toBe("2024");
    });

    test("should return quarter format for date_format 3 through 6", () => {
      expect(
        resolveReleaseDate([{ date: 1704067200, y: 2025, date_format: 3 }]),
      ).toBe("2025-Q1");
      expect(
        resolveReleaseDate([{ date: 1704067200, y: 2025, date_format: 4 }]),
      ).toBe("2025-Q2");
      expect(
        resolveReleaseDate([{ date: 1704067200, y: 2025, date_format: 5 }]),
      ).toBe("2025-Q3");
      expect(
        resolveReleaseDate([{ date: 1704067200, y: 2025, date_format: 6 }]),
      ).toBe("2025-Q4");
    });

    test("should return an empty string for date_format 7 (TBD) and unknown formats", () => {
      expect(
        resolveReleaseDate([{ date: 1704067200, y: 2025, date_format: 7 }]),
      ).toBe("");
      expect(
        resolveReleaseDate([{ date: 1704067200, y: 2025, date_format: 99 }]),
      ).toBe("");
    });
  });

  describe("createIgdbClient", () => {
    test("should throw failed-precondition HttpsError when IGDB_CLIENT_ID is missing", async () => {
      delete process.env.IGDB_CLIENT_ID;

      await expect(createIgdbClient()).rejects.toThrow(HttpsError);
      await expect(createIgdbClient()).rejects.toThrow(
        "IGDB client ID and secret must be set in environment variables",
      );
    });

    test("should throw failed-precondition HttpsError when IGDB_CLIENT_SECRET is missing", async () => {
      delete process.env.IGDB_CLIENT_SECRET;

      await expect(createIgdbClient()).rejects.toThrow(HttpsError);
      await expect(createIgdbClient()).rejects.toThrow(
        "IGDB client ID and secret must be set in environment variables",
      );
    });

    test("should authenticate via Twitch OAuth and return an initialized igdb client", async () => {
      const mockClient = { request: jest.fn() };
      const mockIgdb = igdb as unknown as jest.Mock;
      mockIgdb.mockReturnValue(mockClient);

      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue({
        json: async () => ({
          access_token: "oauth-token-123",
          expires_in: 3600,
          token_type: "bearer",
        }),
      } as Response);
      global.fetch = mockFetch;

      const client = await createIgdbClient();

      expect(mockFetch).toHaveBeenCalledTimes(1);
      const [calledUrl, calledInit] = mockFetch.mock.calls[0];
      expect(calledUrl.toString()).toBe(
        "https://id.twitch.tv/oauth2/token?client_id=test-client-id&client_secret=test-client-secret&grant_type=client_credentials",
      );
      expect(calledInit?.method).toBe("POST");
      expect(calledInit?.signal).toBeInstanceOf(AbortSignal);
      expect(mockIgdb).toHaveBeenCalledWith(
        "test-client-id",
        "oauth-token-123",
        { timeout: 5000 },
      );
      expect(client).toBe(mockClient);
    });

    test("should log error and throw unauthenticated HttpsError when fetch fails", async () => {
      const networkError = new Error("Network failure");
      global.fetch = jest.fn<typeof fetch>().mockRejectedValue(networkError);

      await expect(createIgdbClient()).rejects.toThrow(HttpsError);
      await expect(createIgdbClient()).rejects.toThrow(
        "Failed to authenticate with IGDB",
      );
      expect(logger.error).toHaveBeenCalledWith(
        "Failed to authenticate with IGDB",
        networkError,
      );
    });

    test("should propagate error without logging when response.json rejects without await", async () => {
      const parseError = new Error("Invalid JSON");
      global.fetch = jest.fn<typeof fetch>().mockResolvedValue({
        json: async () => {
          throw parseError;
        },
      } as unknown as Response);

      await expect(createIgdbClient()).rejects.toThrow("Invalid JSON");
      expect(logger.error).not.toHaveBeenCalled();
    });
  });

  describe("standardGameFields", () => {
    test("should include expected IGDB game fields", () => {
      expect(standardGameFields).toEqual([
        "name",
        "slug",
        "cover.image_id",
        "release_dates.date",
        "release_dates.y",
        "release_dates.date_format",
      ]);
    });
  });
});
