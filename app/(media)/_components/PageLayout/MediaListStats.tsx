import React, { useMemo } from "react";
import { Box, Skeleton, SxProps, Typography } from "@mui/material";
import {
  getListStats,
  useMediaContext,
} from "@/app/(media)/_components/MediaContext";

const statsSx: SxProps = {
  display: "flex",
  justifyContent: "center",
  flexWrap: "wrap",
  columnGap: { xs: 2, sm: 3 },
  rowGap: 0.5,
  mt: 0,
  mb: 2,
};

export default function MediaListStats() {
  const { items, loading } = useMediaContext();
  const { total, owned, released } = useMemo(
    () => getListStats(items),
    [items],
  );
  const stats = { Total: total, Owned: owned, Released: released };

  return (
    <Box component="dl" aria-label="List statistics" sx={statsSx}>
      {Object.entries(stats).map(([label, count]) => (
        <Box key={label} sx={{ display: "flex", gap: 0.75 }}>
          <Typography component="dt" variant="body2" color="textSecondary">
            {label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ fontWeight: 500 }}>
            {loading ? <Skeleton width="2ch" /> : count}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
