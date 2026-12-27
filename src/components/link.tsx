"use client";

import NextLink from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * Next's link, loading its page ahead only once someone points at or touches it.
 * Loading every link in view costs dozens of requests for one visit.
 */
export default function Link({ onMouseEnter, onTouchStart, ...props }: ComponentProps<typeof NextLink>) {
  const [wanted, setWanted] = useState(false);
  return (
    <NextLink
      prefetch={wanted ? null : false}
      {...props}
      onMouseEnter={(event) => {
        setWanted(true);
        onMouseEnter?.(event);
      }}
      onTouchStart={(event) => {
        setWanted(true);
        onTouchStart?.(event);
      }}
    />
  );
}
