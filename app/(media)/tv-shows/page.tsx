"use client";

import React from "react";
import TvShow from "@/app/(media)/tv-shows/TvShow";
import PageLayout from "@/app/(media)/_components/PageLayout";
import { MAIN_COLOR } from "@/app/(media)/tv-shows/color";
import { handleNewItemsSearch } from "@/app/(media)/tv-shows/handleNewItemsSearch";

export default function Page() {
  return (
    <PageLayout
      mediaModel={TvShow}
      onSearch={handleNewItemsSearch}
      themeSecondaryColor={MAIN_COLOR}
    />
  );
}
