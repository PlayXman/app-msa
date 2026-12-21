import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import TvShow from "./TvShow";
import { Tmdb } from "@/models/services/Tmdb";
import { config } from "@/models/utils/config";

const mockFillTvShow = jest.fn<(tvShow: TvShow) => Promise<void>>();

jest.mock("@/models/services/Tmdb", () => ({
  Tmdb: jest.fn().mockImplementation(() => ({
    fillTvShow: mockFillTvShow,
  })),
}));

describe("TvShow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getters", () => {
    test("should return tmdb vendor ID as mainVendorId when present", () => {
      const tvShow = new TvShow({ vendorIds: { tmdb: "tmdb-show-123" } });
      expect(tvShow.mainVendorId).toBe("tmdb-show-123");
    });

    test("should return null as mainVendorId when vendorIds or tmdb is missing", () => {
      const tvShowWithoutVendors = new TvShow();
      const tvShowWithEmptyVendors = new TvShow({ vendorIds: {} });

      expect(tvShowWithoutVendors.mainVendorId).toBeNull();
      expect(tvShowWithEmptyVendors.mainVendorId).toBeNull();
    });

    test('should return "TvShows" as modelName', () => {
      const tvShow = new TvShow();
      expect(tvShow.modelName).toBe("TvShows");
    });

    test("should return 100 as batchOperationConcurrencyLimit", () => {
      const tvShow = new TvShow();
      expect(tvShow.batchOperationConcurrencyLimit).toBe(100);
    });

    test("should build trakt, imdb, and csfd tv show infoLinks using encoded title", () => {
      const tvShow = new TvShow({ title: "Star Trek: Picard" });

      expect(tvShow.infoLinks).toEqual([
        {
          variant: "trakt",
          url: `${config.vendors.traktTv.tvShowSearchUrl}Star+Trek+Picard`,
        },
        {
          variant: "imdb",
          url: `${config.vendors.imdbCom.tvShowSearchUrl}Star+Trek+Picard`,
        },
        {
          variant: "csfd",
          url: `${config.vendors.csfdCz.tvShowSearchUrl}Star+Trek+Picard`,
        },
      ]);
    });

    test("should return imdb tv show search URL with encoded title as searchInfoLink", () => {
      const tvShow = new TvShow({ title: "Severance" });
      expect(tvShow.searchInfoLink).toBe(
        `${config.vendors.imdbCom.tvShowSearchUrl}Severance`,
      );
    });
  });

  describe("refresh", () => {
    test("should fill all tv shows that have an id and return the items array", async () => {
      const tvShow1 = new TvShow({ id: "1", title: "Show 1" });
      const tvShow2 = new TvShow({ id: "2", title: "Show 2" });
      mockFillTvShow.mockResolvedValue(undefined);

      const result = await tvShow1.refresh([tvShow1, tvShow2]);

      expect(Tmdb).toHaveBeenCalledTimes(1);
      expect(mockFillTvShow).toHaveBeenCalledTimes(2);
      expect(mockFillTvShow).toHaveBeenCalledWith(tvShow1);
      expect(mockFillTvShow).toHaveBeenCalledWith(tvShow2);
      expect(result).toEqual([tvShow1, tvShow2]);
    });

    test("should log an error and skip calling fillTvShow when an item has no id", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const tvShowWithoutId = new TvShow({ title: "No ID Show" });
      const tvShowWithId = new TvShow({ id: "2", title: "Valid Show" });
      mockFillTvShow.mockResolvedValue(undefined);

      const result = await tvShowWithId.refresh([
        tvShowWithoutId,
        tvShowWithId,
      ]);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Missing ID",
        tvShowWithoutId,
      );
      expect(mockFillTvShow).toHaveBeenCalledTimes(1);
      expect(mockFillTvShow).toHaveBeenCalledWith(tvShowWithId);
      expect(result).toEqual([tvShowWithoutId, tvShowWithId]);

      consoleErrorSpy.mockRestore();
    });

    test("should catch errors from fillTvShow, log them, and continue refreshing remaining items", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const error = new Error("TMDB error");
      const tvShow1 = new TvShow({ id: "1", title: "Failing Show" });
      const tvShow2 = new TvShow({ id: "2", title: "Passing Show" });
      mockFillTvShow
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce(undefined);

      const result = await tvShow1.refresh([tvShow1, tvShow2]);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Failed to refresh 1",
        error,
      );
      expect(mockFillTvShow).toHaveBeenCalledTimes(2);
      expect(result).toEqual([tvShow1, tvShow2]);

      consoleErrorSpy.mockRestore();
    });
  });
});
