import { describe, test, expect } from "@jest/globals";
import Media from "@/models/Media";
import { MediaContextItem, toMediaList } from "./context";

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
