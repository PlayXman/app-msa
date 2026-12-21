import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import { handleNewItemsSearch } from "./handleNewItemsSearch";
import { Tmdb } from "@/models/services/Tmdb";
import Movie from "@/app/(media)/movies/Movie";

const mockSearchMovies = jest.fn<(title: string) => Promise<Movie[]>>();

jest.mock("@/models/services/Tmdb", () => ({
  Tmdb: jest.fn().mockImplementation(() => ({
    searchMovies: mockSearchMovies,
  })),
}));

describe("movies handleNewItemsSearch", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return an empty array without calling Tmdb when searchText is empty", async () => {
    const result = await handleNewItemsSearch("");

    expect(result).toEqual([]);
    expect(Tmdb).not.toHaveBeenCalled();
    expect(mockSearchMovies).not.toHaveBeenCalled();
  });

  test("should call Tmdb.searchMovies and return matching movies when searchText is provided", async () => {
    const expectedMovies = [new Movie({ title: "Inception" })];
    mockSearchMovies.mockResolvedValue(expectedMovies);

    const result = await handleNewItemsSearch("Inception");

    expect(Tmdb).toHaveBeenCalledTimes(1);
    expect(mockSearchMovies).toHaveBeenCalledWith("Inception");
    expect(result).toBe(expectedMovies);
  });
});
