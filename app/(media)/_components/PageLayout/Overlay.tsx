import React from "react";
import { Box, SxProps, Theme } from "@mui/material";
import AppBar, { Props as AppBarProps } from "@/app/(media)/_components/AppBar";
import MediaListStats from "@/app/(media)/_components/PageLayout/MediaListStats";
import Alphabet, {
  SX_WIDTH as alphabetWidth,
} from "@/app/(media)/_components/Alphabet/Alphabet";
import MediaGrid, {
  Props as MediaGridProps,
} from "@/app/(media)/_components/MediaGrid/MediaGrid";

const rootSx: SxProps = {
  display: "flex",
  "--layoutOrientation": {
    xs: "column",
    sm: "column-reverse",
  },
  flexDirection: "var(--layoutOrientation)",
};
const contentSx: SxProps<Theme> = {
  paddingLeft: (theme) => `max(6%, ${theme.spacing(2)})`,
  paddingRight: (theme) => `max(6%, ${theme.spacing(alphabetWidth + 0.5)})`,
  paddingTop: "min(8%, 3em)",
  paddingBottom: "min(8%, 3em)",
};
const alphabetContainerSx: SxProps<Theme> = {
  display: "flex",
  flexDirection: "var(--layoutOrientation)",
  position: "fixed",
  top: 0,
  right: 0,
  bottom: 0,
};
const alphabetSx: SxProps<Theme> = {
  display: "flex",
  flexGrow: 1,
  justifyContent: "center",
  overflow: "auto",
};
const toolbarSx: SxProps = {
  height: {
    xs: 56 + 8,
    sm: 64 + 8,
  },
  flexShrink: 0,
};

export type Props = Pick<AppBarProps, "onSearch"> &
  Pick<MediaGridProps, "extraActions">;

export default function Overlay({ onSearch, extraActions }: Props) {
  return (
    <Box sx={rootSx}>
      <Box component="main" sx={contentSx}>
        <MediaListStats />
        <MediaGrid extraActions={extraActions} />
      </Box>
      <Box sx={alphabetContainerSx}>
        <Box sx={alphabetSx}>
          <Alphabet />
        </Box>
        <Box sx={toolbarSx} />
      </Box>
      <Box sx={toolbarSx} />
      <AppBar onSearch={onSearch} />
    </Box>
  );
}
