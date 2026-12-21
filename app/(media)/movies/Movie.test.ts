import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import Movie from "./Movie";
import { Tmdb } from "@/models/services/Tmdb";
import { config } from "@/models/utils/config";

const mockFillMovie = jest.fn<(movie: Movie) => Promise<void>>();

jest.mock("@/models/services/Tmdb", () => ({
  Tmdb: jest.fn().mockImplementation(() => ({
    fillMovie: mockFillMovie,
  })),
}));

describe("Movie", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getters", () => {
    test("should return tmdb vendor ID as mainVendorId when present", () => {
      const movie = new Movie({ vendorIds: { tmdb: "tmdb-123" } });
      expect(movie.mainVendorId).toBe("tmdb-123");
    });

    test("should return null as mainVendorId when vendorIds or tmdb is missing", () => {
      const movieWithoutVendors = new Movie();
      const movieWithEmptyVendors = new Movie({ vendorIds: {} });

      expect(movieWithoutVendors.mainVendorId).toBeNull();
      expect(movieWithEmptyVendors.mainVendorId).toBeNull();
    });

    test('should return "Movies" as modelName', () => {
      const movie = new Movie();
      expect(movie.modelName).toBe("Movies");
    });

    test("should return 100 as batchOperationConcurrencyLimit", () => {
      const movie = new Movie();
      expect(movie.batchOperationConcurrencyLimit).toBe(100);
    });

    test("should build trakt, imdb, and csfd movie infoLinks using encoded title", () => {
      const movie = new Movie({ title: "Mad Max: Fury Road" });

      expect(movie.infoLinks).toEqual([
        {
          variant: "trakt",
          url: `${config.vendors.traktTv.movieSearchUrl}Mad+Max+Fury+Road`,
        },
        {
          variant: "imdb",
          url: `${config.vendors.imdbCom.movieSearchUrl}Mad+Max+Fury+Road`,
        },
        {
          variant: "csfd",
          url: `${config.vendors.csfdCz.movieSearchUrl}Mad+Max+Fury+Road`,
        },
      ]);
    });

    test("should return imdb movie search URL with encoded title as searchInfoLink", () => {
      const movie = new Movie({ title: "The Matrix" });
      expect(movie.searchInfoLink).toBe(
        `${config.vendors.imdbCom.movieSearchUrl}The+Matrix`,
      );
    });
  });

  describe("refresh", () => {
    test("should fill all movies that have an id and return the items array", async () => {
      const movie1 = new Movie({ id: "1", title: "Movie 1" });
      const movie2 = new Movie({ id: "2", title: "Movie 2" });
      mockFillMovie.mockResolvedValue(undefined);

      const result = await movie1.refresh([movie1, movie2]);

      expect(Tmdb).toHaveBeenCalledTimes(1);
      expect(mockFillMovie).toHaveBeenCalledTimes(2);
      expect(mockFillMovie).toHaveBeenCalledWith(movie1);
      expect(mockFillMovie).toHaveBeenCalledWith(movie2);
      expect(result).toEqual([movie1, movie2]);
    });

    test("should log an error and skip calling fillMovie when an item has no id", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const movieWithoutId = new Movie({ title: "No ID Movie" });
      const movieWithId = new Movie({ id: "2", title: "Valid Movie" });
      mockFillMovie.mockResolvedValue(undefined);

      const result = await movieWithId.refresh([movieWithoutId, movieWithId]);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Missing ID",
        movieWithoutId,
      );
      expect(mockFillMovie).toHaveBeenCalledTimes(1);
      expect(mockFillMovie).toHaveBeenCalledWith(movieWithId);
      expect(result).toEqual([movieWithoutId, movieWithId]);

      consoleErrorSpy.mockRestore();
    });

    test("should catch errors from fillMovie, log them, and continue refreshing remaining items", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const error = new Error("TMDB error");
      const movie1 = new Movie({ id: "1", title: "Failing Movie" });
      const movie2 = new Movie({ id: "2", title: "Passing Movie" });
      mockFillMovie
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce(undefined);

      const result = await movie1.refresh([movie1, movie2]);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Failed to refresh 1",
        error,
      );
      expect(mockFillMovie).toHaveBeenCalledTimes(2);
      expect(result).toEqual([movie1, movie2]);

      consoleErrorSpy.mockRestore();
    });
  });
});
