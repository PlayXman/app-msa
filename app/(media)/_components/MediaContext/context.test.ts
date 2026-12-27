import { describe, test, expect } from "@jest/globals";
import Media, { Status } from "@/models/Media";
import { getListStats, MediaContextItem, toMediaList } from "./context";

class TestMedia extends Media {
  get mainVendorId(): string | number | null {
    return this.id;
  }
  get modelName(): string {
    return "test";
  }
  get batchOperationConcurrencyLimit(): number {
    return 10;
  }
  get infoLinks() {
    return [];
  }
  get searchInfoLink(): string {
    return "";
  }
  refresh(items: Media[]): Promise<Media[]> {
    return Promise.resolve(items);
  }
}

describe("toMediaList", () => {
  test("should return an empty array when given an empty list", () => {
    expect(toMediaList([])).toEqual([]);
  });

  test("should extract the model instance from each MediaContextItem in order", () => {
    const media1 = new TestMedia({ id: "1", title: "First" });
    const media2 = new TestMedia({ id: "2", title: "Second" });
    const media3 = new TestMedia({ id: "3", title: "Third" });

    const items: MediaContextItem[] = [
      { id: "1", display: true, model: media1 },
      { id: "2", display: false, model: media2 },
      { id: "3", display: true, model: media3 },
    ];

    const result = toMediaList(items);

    expect(result).toHaveLength(3);
    expect(result[0]).toBe(media1);
    expect(result[1]).toBe(media2);
    expect(result[2]).toBe(media3);
  });
});

describe("getListStats", () => {
  test("should return zero counts for an empty list", () => {
    expect(getListStats([])).toEqual({ total: 0, owned: 0, released: 0 });
  });

  test("should count owned and released items independently across the whole list", () => {
    const items = [
      new TestMedia({ status: Status.OWNED, releaseDate: "2000-01-01" }),
      new TestMedia({ status: Status.OWNED, releaseDate: "2999-01-01" }),
      new TestMedia({ status: Status.DOWNLOADABLE, releaseDate: "2000-01-01" }),
      new TestMedia({ releaseDate: "2000-01-01" }),
      new TestMedia(),
    ].map((model, i) => ({ id: String(i), display: i !== 0, model }));

    expect(getListStats(items)).toEqual({ total: 5, owned: 2, released: 3 });
  });
});
