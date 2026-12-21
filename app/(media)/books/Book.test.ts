import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import Book from "./Book";
import GoogleBooks from "@/models/services/GoogleBooks";
import { config } from "@/models/utils/config";

const mockFillBook = jest.fn<(book: Book) => Promise<void>>();

jest.mock("@/models/services/GoogleBooks", () => {
  return jest.fn().mockImplementation(() => ({
    fillBook: mockFillBook,
  }));
});

describe("Book", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getters", () => {
    test("should return googleBooks vendor ID as mainVendorId when present", () => {
      const book = new Book({ vendorIds: { googleBooks: "gb-123" } });
      expect(book.mainVendorId).toBe("gb-123");
    });

    test("should return null as mainVendorId when vendorIds or googleBooks is missing", () => {
      const bookWithoutVendors = new Book();
      const bookWithEmptyVendors = new Book({ vendorIds: {} });

      expect(bookWithoutVendors.mainVendorId).toBeNull();
      expect(bookWithEmptyVendors.mainVendorId).toBeNull();
    });

    test('should return "Books" as modelName', () => {
      const book = new Book();
      expect(book.modelName).toBe("Books");
    });

    test("should return 50 as batchOperationConcurrencyLimit", () => {
      const book = new Book();
      expect(book.batchOperationConcurrencyLimit).toBe(50);
    });

    test("should build googleBooks, amazon, and goodreads infoLinks using encoded title and vendor ID", () => {
      const book = new Book({
        title: "Dune: Messiah",
        vendorIds: { googleBooks: "gb-456" },
      });

      expect(book.infoLinks).toEqual([
        {
          variant: "googleBooks",
          url: `${config.vendors.googleBooks.infoUrl}gb-456`,
        },
        {
          variant: "amazon",
          url: `${config.vendors.amazonCom.searchUrl}Dune+Messiah`,
        },
        {
          variant: "goodreads",
          url: `${config.vendors.goodreadsCom.searchUrl}Dune+Messiah`,
        },
      ]);
    });

    test("should return googleBooks info URL with vendor ID as searchInfoLink", () => {
      const book = new Book({ vendorIds: { googleBooks: "gb-789" } });
      expect(book.searchInfoLink).toBe(
        `${config.vendors.googleBooks.infoUrl}gb-789`,
      );
    });
  });

  describe("refresh", () => {
    test("should fill all books that have an id and return the items array", async () => {
      const book1 = new Book({ id: "1", title: "Book 1" });
      const book2 = new Book({ id: "2", title: "Book 2" });
      mockFillBook.mockResolvedValue(undefined);

      const result = await book1.refresh([book1, book2]);

      expect(GoogleBooks).toHaveBeenCalledTimes(1);
      expect(mockFillBook).toHaveBeenCalledTimes(2);
      expect(mockFillBook).toHaveBeenCalledWith(book1);
      expect(mockFillBook).toHaveBeenCalledWith(book2);
      expect(result).toEqual([book1, book2]);
    });

    test("should log an error and skip calling fillBook when an item has no id", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const bookWithoutId = new Book({ title: "No ID Book" });
      const bookWithId = new Book({ id: "2", title: "Valid Book" });
      mockFillBook.mockResolvedValue(undefined);

      const result = await bookWithId.refresh([bookWithoutId, bookWithId]);

      expect(consoleErrorSpy).toHaveBeenCalledWith("Missing ID", bookWithoutId);
      expect(mockFillBook).toHaveBeenCalledTimes(1);
      expect(mockFillBook).toHaveBeenCalledWith(bookWithId);
      expect(result).toEqual([bookWithoutId, bookWithId]);

      consoleErrorSpy.mockRestore();
    });

    test("should catch errors from fillBook, log them, and continue refreshing remaining items", async () => {
      const consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation(() => {});
      const error = new Error("API error");
      const book1 = new Book({ id: "1", title: "Failing Book" });
      const book2 = new Book({ id: "2", title: "Passing Book" });
      mockFillBook
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce(undefined);

      const result = await book1.refresh([book1, book2]);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Failed to refresh 1",
        error,
      );
      expect(mockFillBook).toHaveBeenCalledTimes(2);
      expect(result).toEqual([book1, book2]);

      consoleErrorSpy.mockRestore();
    });
  });
});
