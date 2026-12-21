import GameCloudFunctions from "@/models/services/GameCloudFunctions";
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

  const gameDataProvider = new GameCloudFunctions();
  return gameDataProvider.searchGames(searchText);
};
