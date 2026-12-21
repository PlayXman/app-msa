import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import { CallableRequest, HttpsError } from "firebase-functions/https";
import * as logger from "firebase-functions/logger";
import { searchGames } from "./searchGames";
import { SearchGamesRequest } from "./types";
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

describe("searchGames handler", () => {
  const mockRequest = jest.fn<(path: string) => Promise<{ data: unknown }>>();
  const mockLimit = jest.fn().mockImplementation(() => ({
    request: mockRequest,
  }));
  const mockWhere = jest.fn().mockImplementation(() => ({
    limit: mockLimit,
  }));
  const mockSearch = jest.fn().mockImplementation(() => ({
    where: mockWhere,
  }));
  const mockFields = jest.fn().mockImplementation(() => ({
    search: mockSearch,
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
      data: { query: "Hades" },
    } as CallableRequest<SearchGamesRequest>;

    await expect(searchGames.run(request)).rejects.toBe(authError);
    expect(createIgdbClient).not.toHaveBeenCalled();
  });

  test("should query IGDB and return formatted SearchGamesResponse", async () => {
    (
      enforceAuthentication as jest.MockedFunction<typeof enforceAuthentication>
    ).mockImplementation(() => {});

    mockRequest.mockResolvedValue({
      data: [
        {
          id: 101,
          name: "Hades",
          slug: "hades",
          cover: { image_id: "co123" },
          release_dates: [{ date: 1600300800, y: 2020, date_format: 0 }],
        },
        {
          id: 102,
          name: "Hades II",
          slug: "hades-ii",
        },
      ],
    });

    const request = {
      auth: { uid: "user-1" },
      data: { query: "Hades" },
    } as CallableRequest<SearchGamesRequest>;

    const result = await searchGames.run(request);

    expect(enforceAuthentication).toHaveBeenCalledWith(request);
    expect(createIgdbClient).toHaveBeenCalledTimes(1);
    expect(mockFields).toHaveBeenCalledWith(standardGameFields);
    expect(mockSearch).toHaveBeenCalledWith("Hades");
    expect(mockWhere).toHaveBeenCalledWith([
      "version_parent = null",
      "game_type = (0,1,2)",
    ]);
    expect(mockLimit).toHaveBeenCalledWith(10);
    expect(mockRequest).toHaveBeenCalledWith("/games");
    expect(result).toEqual({
      games: [
        {
          igdbId: 101,
          name: "Hades",
          slug: "hades",
          imageUrl:
            "https://images.igdb.com/igdb/image/upload/t_cover_big/co123.jpg",
          releaseDate: "2020-09-17T00:00:00.000Z",
        },
        {
          igdbId: 102,
          name: "Hades II",
          slug: "hades-ii",
          imageUrl: "",
          releaseDate: "",
        },
      ],
    });
  });

  test("should handle missing request.data gracefully when querying IGDB", async () => {
    (
      enforceAuthentication as jest.MockedFunction<typeof enforceAuthentication>
    ).mockImplementation(() => {});
    mockRequest.mockResolvedValue({ data: [] });

    const request = {} as CallableRequest<SearchGamesRequest>;
    const result = await searchGames.run(request);

    expect(mockSearch).toHaveBeenCalledWith(undefined);
    expect(result).toEqual({ games: [] });
  });

  test("should log error and throw internal HttpsError when IGDB request fails", async () => {
    (
      enforceAuthentication as jest.MockedFunction<typeof enforceAuthentication>
    ).mockImplementation(() => {});
    const igdbError = new Error("IGDB timeout");
    mockRequest.mockRejectedValue(igdbError);

    const request = {
      data: { query: "Portal" },
    } as CallableRequest<SearchGamesRequest>;

    await expect(searchGames.run(request)).rejects.toThrow(HttpsError);
    await expect(searchGames.run(request)).rejects.toThrow(
      "Failed to search games from IGDB",
    );
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to search games from IGDB",
      igdbError,
    );
  });
});
