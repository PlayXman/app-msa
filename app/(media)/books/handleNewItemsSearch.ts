import GoogleBooks from "@/models/services/GoogleBooks";
import type { Props as PageLayoutProps } from "@/app/(media)/_components/PageLayout";

/**
 * Search for new items.
 */
export const handleNewItemsSearch: PageLayoutProps["onSearch"] = async (
  searchText,
) => {
  if (!searchText) {
    return [];
  }

  const googleBooks = new GoogleBooks();
  return googleBooks.searchBooks(searchText);
};
