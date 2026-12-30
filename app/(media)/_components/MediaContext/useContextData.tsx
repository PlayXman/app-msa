import Media, { Status } from "@/models/Media";
import { MediaContextItem } from "@/app/(media)/_components/MediaContext/context";
import { ActionDispatch, useReducer } from "react";
import { MediaSearchEngine } from "@/models/MediaSearchEngine";

export interface ReducerValue {
  loading: boolean;
  items: MediaContextItem[];
  selectedItems: Set<Media>;
  searchEngine: MediaSearchEngine;
}

export type ReducerActions =
  | { type: "load"; mediaItems: Media[]; override?: boolean }
  | { type: "add"; item: MediaContextItem }
  | { type: "remove"; id: MediaContextItem["id"] }
  | { type: "update"; item: MediaContextItem }
  | { type: "filter"; text?: string; isReleased?: boolean; status?: Status }
  | { type: "toggleSelect"; item: Media | null };

export function reducer(
  state: ReducerValue,
  action: ReducerActions,
): ReducerValue {
  switch (action.type) {
    case "load": {
      const items =
        !state.loading && !action.override
          ? state.items
          : action.mediaItems.map((item) => {
              return {
                id: item.id,
                display: true,
                model: item,
              };
            });
      return {
        loading: false,
        selectedItems: new Set(),
        items,
        searchEngine: new MediaSearchEngine(items.map((i) => i.model)),
      };
    }
    case "add":
      state.searchEngine.addItemIndex(action.item.model);

      return {
        loading: state.loading,
        selectedItems: state.selectedItems,
        items: [action.item, ...state.items],
        searchEngine: state.searchEngine,
      };
    case "remove":
      state.searchEngine.removeItemIndex(action.id);

      return {
        loading: state.loading,
        selectedItems: state.selectedItems,
        items: state.items.filter((item) => item.id !== action.id),
        searchEngine: state.searchEngine,
      };
    case "update": {
      const nextItems = state.items.map((item) => {
        if (item.id === action.item.id) {
          return {
            ...action.item,
            model: action.item.model.clone(),
          };
        }

        return item;
      });

      state.searchEngine.setItemsIndex(nextItems.map((i) => i.model));

      return {
        loading: state.loading,
        selectedItems: state.selectedItems,
        items: nextItems,
        searchEngine: state.searchEngine,
      };
    }
    case "filter": {
      const searchResults = state.searchEngine.search({
        title: action.text,
        isReleased: action.isReleased,
        status: action.status,
      });

      return {
        loading: state.loading,
        selectedItems: state.selectedItems,
        items: state.items.map((item) => {
          const display =
            searchResults === null || searchResults.includes(item.model);

          if (item.display === display) {
            return item;
          }

          return {
            ...item,
            display,
          };
        }),
        searchEngine: state.searchEngine,
      };
    }
    case "toggleSelect":
      const nextSelectedItems = new Set(state.selectedItems);
      if (action.item == null) {
        nextSelectedItems.clear();
      } else if (nextSelectedItems.has(action.item)) {
        nextSelectedItems.delete(action.item);
      } else {
        nextSelectedItems.add(action.item);
      }

      return {
        loading: state.loading,
        selectedItems: nextSelectedItems,
        items: state.items,
        searchEngine: state.searchEngine,
      };
    default:
      throw new Error(`Unknown action type`);
  }
}

export const initialState: ReducerValue = {
  loading: true,
  items: [],
  selectedItems: new Set<Media>(),
  searchEngine: new MediaSearchEngine([]),
};

export function useContextData(): [
  ReducerValue,
  ActionDispatch<[action: ReducerActions]>,
] {
  return useReducer(reducer, initialState);
}
