import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import Game from "./Game";
import GameCloudFunctions from "@/models/services/GameCloudFunctions";
import { config } from "@/models/utils/config";

const mockFillGames = jest.fn<(games: Game[]) => Promise<void>>();

jest.mock("@/models/services/GameCloudFunctions", () => {
  return jest.fn().mockImplementation(() => ({
    fillGames: mockFillGames,
  }));
});

describe("Game", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getters", () => {
    test("should return igdb vendor ID as mainVendorId when present", () => {
      const game = new Game({ vendorIds: { igdb: 42 } });
      expect(game.mainVendorId).toBe(42);
    });

    test("should return null as mainVendorId when vendorIds or igdb is missing", () => {
      const gameWithoutVendors = new Game();
      const gameWithoutIgdb = new Game({ vendorIds: { giantBomb: "gb-1" } });

      expect(gameWithoutVendors.mainVendorId).toBeNull();
      expect(gameWithoutIgdb.mainVendorId).toBeNull();
    });

    test('should return "Games" as modelName', () => {
      const game = new Game();
      expect(game.modelName).toBe("Games");
    });

    test("should return 500 as batchOperationConcurrencyLimit", () => {
      const game = new Game();
      expect(game.batchOperationConcurrencyLimit).toBe(500);
    });

    test("should build games, epicStore, steam, and steamDB infoLinks using encoded title", () => {
      const game = new Game({ title: "Half-Life: Alyx" });

      expect(game.infoLinks).toEqual([
        {
          variant: "games",
          url: `${config.vendors.gamesCz.searchUrl}Half-Life+Alyx`,
        },
        {
          variant: "epicStore",
          url: `${config.vendors.epicgamesCom.searchUrl}Half-Life+Alyx`,
        },
        {
          variant: "steam",
          url: `${config.vendors.steampoweredCom.searchUrl}Half-Life+Alyx`,
        },
        {
          variant: "steamDB",
          url: `${config.vendors.steamdbInfo.searchUrl}Half-Life+Alyx`,
        },
      ]);
    });

    test("should return games.cz search URL with encoded title as searchInfoLink", () => {
      const game = new Game({ title: "Portal: Reloaded" });
      expect(game.searchInfoLink).toBe(
        `${config.vendors.gamesCz.searchUrl}Portal+Reloaded`,
      );
    });
  });

  describe("refresh", () => {
    test("should call GameCloudFunctions.fillGames with items and return the items array", async () => {
      const game1 = new Game({ id: "1", title: "Game 1" });
      const game2 = new Game({ id: "2", title: "Game 2" });
      mockFillGames.mockResolvedValue(undefined);

      const items = [game1, game2];
      const result = await game1.refresh(items);

      expect(GameCloudFunctions).toHaveBeenCalledTimes(1);
      expect(mockFillGames).toHaveBeenCalledWith(items);
      expect(result).toBe(items);
    });

    test("should propagate errors thrown by GameCloudFunctions.fillGames", async () => {
      const game = new Game({ id: "1", title: "Game 1" });
      const error = new Error("Cloud function failure");
      mockFillGames.mockRejectedValue(error);

      await expect(game.refresh([game])).rejects.toThrow(
        "Cloud function failure",
      );
    });
  });
});
