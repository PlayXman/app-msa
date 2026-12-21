import { describe, test, expect, jest, beforeEach } from "@jest/globals";
import { handleNewItemsSearch } from "./handleNewItemsSearch";
import GoogleBooks from "@/models/services/GoogleBooks";
import Book from "@/app/(media)/books/Book";

const mockSearchBooks = jest.fn<(title: string) => Promise<Book[]>>();

jest.mock("@/models/services/GoogleBooks", () => {
  return jest.fn().mockImplementation(() => ({
    searchBooks: mockSearchBooks,
  }));
});

describe("books handleNewItemsSearch", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("should return an empty array without calling GoogleBooks when searchText is empty", async () => {
    const result = await handleNewItemsSearch("");

    expect(result).toEqual([]);
    expect(GoogleBooks).not.toHaveBeenCalled();
    expect(mockSearchBooks).not.toHaveBeenCalled();
  });

  test("should call GoogleBooks.searchBooks and return matching books when searchText is provided", async () => {
    const expectedBooks = [new Book({ title: "Dune" })];
    mockSearchBooks.mockResolvedValue(expectedBooks);

    const result = await handleNewItemsSearch("Dune");

    expect(GoogleBooks).toHaveBeenCalledTimes(1);
    expect(mockSearchBooks).toHaveBeenCalledWith("Dune");
    expect(result).toBe(expectedBooks);
  });
});
