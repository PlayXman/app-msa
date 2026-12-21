import { describe, test, expect, jest } from "@jest/globals";
import { setGlobalOptions } from "firebase-functions";
import * as functionsIndex from "./index";
import { searchGames } from "./handlers/searchGames";
import { refreshGames } from "./handlers/refreshGames";

jest.mock("firebase-functions", () => ({
  setGlobalOptions: jest.fn(),
}));

jest.mock("./handlers/searchGames", () => ({
  searchGames: { mockHandler: "searchGames" },
}));

jest.mock("./handlers/refreshGames", () => ({
  refreshGames: { mockHandler: "refreshGames" },
}));

describe("functions index", () => {
  test("should configure global options with maxInstances 2 and timeoutSeconds 30", () => {
    expect(setGlobalOptions).toHaveBeenCalledWith({
      maxInstances: 2,
      timeoutSeconds: 30,
    });
  });

  test("should export searchGames and refreshGames handlers", () => {
    expect(functionsIndex.searchGames).toBe(searchGames);
    expect(functionsIndex.refreshGames).toBe(refreshGames);
  });
});
