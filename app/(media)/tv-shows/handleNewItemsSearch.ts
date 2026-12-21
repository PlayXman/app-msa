import { Tmdb } from "@/models/services/Tmdb";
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

  const tmdb = new Tmdb();
  return tmdb.searchTvShows(searchText);
};
