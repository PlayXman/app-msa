import React, { useCallback, useRef } from "react";
import {
  InputAdornment,
  SxProps,
  TextField,
  TextFieldProps,
  Theme,
} from "@mui/material";
import IconButton from "@/components/IconButton";
import { Clear as ClearIcon } from "@mui/icons-material";

const searchFieldSx: SxProps<Theme> = {
  borderRadius: "999px",
  paddingLeft: 1,
  background: `rgba(32, 32, 32, 0.95)`,
  boxShadow: (theme) => theme.shadows["8"],
};

export interface Props extends Pick<
  TextFieldProps,
  "placeholder" | "color" | "autoFocus" | "fullWidth" | "name"
> {
  /**
   * @param value Search text or empty string.
   */
  onChange: (value: string) => void;
  value?: string;
}

export default function SearchField({
  value = "",
  onChange,
  ...restProps
}: Props) {
  const searchFieldRef = useRef<HTMLDivElement>(null);

  const handleChange = useCallback<NonNullable<TextFieldProps["onChange"]>>(
    (event) => {
      onChange(event.target.value);
    },
    [onChange],
  );
  const handleClear = useCallback(() => {
    onChange("");
    searchFieldRef.current?.focus();
  }, [onChange]);

  return (
    <TextField
      type="search"
      margin="none"
      variant="outlined"
      value={value}
      onChange={handleChange}
      slotProps={{
        input: {
          inputRef: searchFieldRef,
          sx: searchFieldSx,
          endAdornment: value.length ? (
            <InputAdornment position="end">
              <IconButton onClick={handleClear}>
                <ClearIcon />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
      {...restProps}
    />
  );
}
