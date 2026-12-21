import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import { handleNewItemsSearch } from "./handleNewItemsSearch";
import GameCloudFunctions from "@/models/services/GameCloudFunctions";
import Game from "@/app/(media)/games/Game";

const mockSearchGames = jest.fn<(title: string) => Promise<Game[]>>();

jest.mock("@/models/services/GameCloudFunctions", () => {
  return jest.fn().mockImplementation(() => ({
    searchGames: mockSearchGames,
  }));
});

describe("games handleNewItemsSearch", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return an empty array without calling GameCloudFunctions when searchText is empty", async () => {
    const result = await handleNewItemsSearch("");

    expect(result).toEqual([]);
    expect(GameCloudFunctions).not.toHaveBeenCalled();
    expect(mockSearchGames).not.toHaveBeenCalled();
  });

  test("should call GameCloudFunctions.searchGames and return matching games when searchText is provided", async () => {
    const expectedGames = [new Game({ title: "Hades" })];
    mockSearchGames.mockResolvedValue(expectedGames);

    const result = await handleNewItemsSearch("Hades");

    expect(GameCloudFunctions).toHaveBeenCalledTimes(1);
    expect(mockSearchGames).toHaveBeenCalledWith("Hades");
    expect(result).toBe(expectedGames);
  });
});
