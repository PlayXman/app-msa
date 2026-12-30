import Fuse from "fuse.js";
import Media, { Status } from "@/models/Media";

/**
 * Fuzzy search engine for media items.
 */
export class MediaSearchEngine {
  private engine: Fuse<Media>;

  /**
   * @param items The items are indexed and searchable.
   */
  constructor(items: Media[]) {
    this.engine = this.createEngine(items);
  }

  /**
   * Searches the media items in search index.
   *
   * Note that the `isReleased` might get stale if the index is created right before the current time progresses after the item release date.
   *
   * @param query Search query.
   * @returns List of media items matching the query. Returns empty list if no items match the query. And returns null if the search query is empty.
   */
  search(query: {
    title?: string;
    isReleased?: boolean;
    status?: Status;
  }): Media[] | null {
    let isSearchable = false;
    const cleanQuery = Object.entries(query).reduce<Record<any, any>>(
      (result, [key, value]) => {
        if (value == null || value === "") {
          return result;
        }

        result[key] = value.toString();
        isSearchable = true;
        return result;
      },
      {},
    );

    if (!isSearchable) {
      return null;
    }

    return this.engine.search(cleanQuery).map((r) => r.item);
  }

  /**
   * Adds media item into search index.
   * @param item Media item to add into index.
   */
  addItemIndex(item: Media): void {
    this.engine.add(item);
  }

  /**
   * Removes media item from the search index.
   * @param itemId Media item ID.
   */
  removeItemIndex(itemId: Media["id"]): void {
    this.engine.remove((doc) => doc.id === itemId);
  }

  /**
   * Sets media item search index with the provided items. Completely replaces the current search index.
   * @param items List of media items to index.
   */
  setItemsIndex(items: Media[]): void {
    this.engine.setCollection(items);
  }

  private createEngine(items: Media[]): Fuse<Media> {
    return new Fuse(items, {
      keys: ["title", "isReleased", "status"] as Array<keyof Media>,
      ignoreDiacritics: true,
      threshold: 0.4,
    });
  }
}
