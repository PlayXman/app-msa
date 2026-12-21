import { describe, test, expect } from "@jest/globals";
import SteamLogoIcon from "@/components/icons/SteamLogoIcon";
import EpicLogoIcon from "@/components/icons/EpicLogoIcon";
import { sortLabels, SPECIAL_LABELS } from "./specialLabels";

describe("sortLabels", () => {
  test("should return empty special and normal label arrays when given an empty array", () => {
    expect(sortLabels([])).toEqual([[], []]);
  });

  test("should place Steam and Epic labels into specialLabels with matching icons", () => {
    const [specialLabels, normalLabels] = sortLabels(["Steam", "Epic"]);

    expect(specialLabels).toEqual([
      { label: "Steam", Icon: SteamLogoIcon },
      { label: "Epic", Icon: EpicLogoIcon },
    ]);
    expect(SPECIAL_LABELS.Steam).toBe(SteamLogoIcon);
    expect(SPECIAL_LABELS.Epic).toBe(EpicLogoIcon);
    expect(normalLabels).toEqual([]);
  });

  test("should place unrecognized labels into normalLabels", () => {
    const [specialLabels, normalLabels] = sortLabels([
      "Action",
      "Indie",
      "RPG",
    ]);

    expect(specialLabels).toEqual([]);
    expect(normalLabels).toEqual(["Action", "Indie", "RPG"]);
  });

  test("should separate mixed special and normal labels while preserving their relative order", () => {
    const [specialLabels, normalLabels] = sortLabels([
      "Action",
      "Steam",
      "RPG",
      "Epic",
      "Co-op",
    ]);

    expect(specialLabels).toEqual([
      { label: "Steam", Icon: SteamLogoIcon },
      { label: "Epic", Icon: EpicLogoIcon },
    ]);
    expect(normalLabels).toEqual(["Action", "RPG", "Co-op"]);
  });

  test("should treat case-mismatched special label names as normal labels", () => {
    const [specialLabels, normalLabels] = sortLabels(["steam", "EPIC"]);

    expect(specialLabels).toEqual([]);
    expect(normalLabels).toEqual(["steam", "EPIC"]);
  });
});
