"use client";

import React from "react";
import Movie from "@/app/(media)/movies/Movie";
import PageLayout from "@/app/(media)/_components/PageLayout";
import { MAIN_COLOR } from "@/app/(media)/movies/color";
import { handleNewItemsSearch } from "@/app/(media)/movies/handleNewItemsSearch";

export default function Page() {
  return (
    <PageLayout
      mediaModel={Movie}
      onSearch={handleNewItemsSearch}
      themeSecondaryColor={MAIN_COLOR}
    />
  );
}
