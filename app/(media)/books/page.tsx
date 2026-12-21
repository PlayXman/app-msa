"use client";

import React from "react";
import Book from "@/app/(media)/books/Book";
import PageLayout from "@/app/(media)/_components/PageLayout";
import { MAIN_COLOR } from "@/app/(media)/books/color";
import { handleNewItemsSearch } from "@/app/(media)/books/handleNewItemsSearch";

export default function Page() {
  return (
    <PageLayout
      mediaModel={Book}
      onSearch={handleNewItemsSearch}
      themeSecondaryColor={MAIN_COLOR}
    />
  );
}
