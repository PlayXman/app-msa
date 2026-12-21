import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import { CallableRequest, HttpsError } from "firebase-functions/https";
import * as logger from "firebase-functions/logger";
import { refreshGames } from "./refreshGames";
import { RefreshGamesRequest } from "./types";
import { enforceAuthentication } from "../utils";
import { createIgdbClient, standardGameFields } from "../services/igdb";

jest.mock("../utils", () => ({
  enforceAuthentication: jest.fn(),
}));

jest.mock("firebase-functions/logger", () => ({
  info: jest.fn(),
  debug: jest.fn(),
  error: jest.fn(),
}));

jest.mock("../services/igdb", () => ({
  createIgdbClient: jest.fn(),
  createImageUrl: jest.fn((id: string | undefined) =>
    id ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${id}.jpg` : "",
  ),
  resolveReleaseDate: jest.fn((dates: Array<{ date: number }>) =>
    dates.length ? new Date(dates[0].date * 1000).toISOString() : "",
  ),
  standardGameFields: [
    "name",
    "slug",
    "cover.image_id",
    "release_dates.date",
    "release_dates.y",
    "release_dates.date_format",
  ],
}));

describe("refreshGames handler", () => {
  const mockRequest = jest.fn<(path: string) => Promise<{ data: unknown }>>();
  const mockLimit = jest.fn().mockImplementation(() => ({
    request: mockRequest,
  }));
  const mockWhere = jest.fn().mockImplementation(() => ({
    limit: mockLimit,
  }));
  const mockFields = jest.fn().mockImplementation(() => ({
    where: mockWhere,
  }));

  beforeEach(() => {
    jest.clearAllMocks();
    (createIgdbClient as jest.MockedFunction<any>).mockResolvedValue({
      fields: mockFields,
    });
  });

  test("should propagate authentication errors without creating an IGDB client", async () => {
    const authError = new HttpsError(
      "unauthenticated",
      "No user authenticated",
    );
    (
      enforceAuthentication as jest.MockedFunction<typeof enforceAuthentication>
    ).mockImplementation(() => {
      throw authError;
    });

    const request = {
      data: { igdbIds: [1, 2] },
    } as CallableRequest<RefreshGamesRequest>;

    await expect(refreshGames.run(request)).rejects.toBe(authError);
    expect(createIgdbClient).not.toHaveBeenCalled();
  });

  test("should throw invalid-argument HttpsError when igdbIds is missing or empty", async () => {
    (
      enforceAuthentication as jest.MockedFunction<typeof enforceAuthentication>
    ).mockImplementation(() => {});

    const requestWithoutData = {} as CallableRequest<RefreshGamesRequest>;
    const requestWithEmptyIds = {
      data: { igdbIds: [] },
    } as unknown as CallableRequest<RefreshGamesRequest>;

    await expect(refreshGames.run(requestWithoutData)).rejects.toThrow(
      HttpsError,
    );
    await expect(refreshGames.run(requestWithoutData)).rejects.toThrow(
      "No IGDB IDs provided",
    );
    await expect(refreshGames.run(requestWithEmptyIds)).rejects.toThrow(
      "No IGDB IDs provided",
    );
    expect(createIgdbClient).not.toHaveBeenCalled();
  });

  test("should query IGDB by joined IDs and return formatted RefreshGamesResponse", async () => {
    (
      enforceAuthentication as jest.MockedFunction<typeof enforceAuthentication>
    ).mockImplementation(() => {});

    mockRequest.mockResolvedValue({
      data: [
        {
          id: 10,
          name: "Portal",
          slug: "portal",
          cover: { image_id: "co999" },
          release_dates: [{ date: 1191974400, y: 2007, date_format: 0 }],
        },
        {
          id: 20,
          name: "Portal 2",
          slug: "portal-2",
        },
      ],
    });

    const request = {
      auth: { uid: "user-1" },
      data: { igdbIds: [10, 20] },
    } as CallableRequest<RefreshGamesRequest>;

    const result = await refreshGames.run(request);

    expect(enforceAuthentication).toHaveBeenCalledWith(request);
    expect(createIgdbClient).toHaveBeenCalledTimes(1);
    expect(mockFields).toHaveBeenCalledWith(standardGameFields);
    expect(mockWhere).toHaveBeenCalledWith(["id = (10,20)"]);
    expect(mockLimit).toHaveBeenCalledWith(500);
    expect(mockRequest).toHaveBeenCalledWith("/games");
    expect(result).toEqual({
      games: [
        {
          igdbId: 10,
          name: "Portal",
          slug: "portal",
          imageUrl:
            "https://images.igdb.com/igdb/image/upload/t_cover_big/co999.jpg",
          releaseDate: "2007-10-10T00:00:00.000Z",
        },
        {
          igdbId: 20,
          name: "Portal 2",
          slug: "portal-2",
          imageUrl: "",
          releaseDate: "",
        },
      ],
    });
  });

  test("should log error and throw internal HttpsError when IGDB request fails", async () => {
    (
      enforceAuthentication as jest.MockedFunction<typeof enforceAuthentication>
    ).mockImplementation(() => {});
    const igdbError = new Error("IGDB failure");
    mockRequest.mockRejectedValue(igdbError);

    const request = {
      data: { igdbIds: [10] },
    } as CallableRequest<RefreshGamesRequest>;

    await expect(refreshGames.run(request)).rejects.toThrow(HttpsError);
    await expect(refreshGames.run(request)).rejects.toThrow(
      "Failed to fetch games from IGDB",
    );
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to fetch games from IGDB",
      igdbError,
    );
  });
});
