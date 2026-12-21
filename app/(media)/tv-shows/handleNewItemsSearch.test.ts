import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import { handleNewItemsSearch } from "./handleNewItemsSearch";
import { Tmdb } from "@/models/services/Tmdb";
import TvShow from "@/app/(media)/tv-shows/TvShow";

const mockSearchTvShows = jest.fn<(title: string) => Promise<TvShow[]>>();

jest.mock("@/models/services/Tmdb", () => ({
  Tmdb: jest.fn().mockImplementation(() => ({
    searchTvShows: mockSearchTvShows,
  })),
}));

describe("tv-shows handleNewItemsSearch", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return an empty array without calling Tmdb when searchText is empty", async () => {
    const result = await handleNewItemsSearch("");

    expect(result).toEqual([]);
    expect(Tmdb).not.toHaveBeenCalled();
    expect(mockSearchTvShows).not.toHaveBeenCalled();
  });

  test("should call Tmdb.searchTvShows and return matching tv shows when searchText is provided", async () => {
    const expectedShows = [new TvShow({ title: "Andor" })];
    mockSearchTvShows.mockResolvedValue(expectedShows);

    const result = await handleNewItemsSearch("Andor");

    expect(Tmdb).toHaveBeenCalledTimes(1);
    expect(mockSearchTvShows).toHaveBeenCalledWith("Andor");
    expect(result).toBe(expectedShows);
  });
});
