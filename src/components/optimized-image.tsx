"use client";

import Image, { type ImageProps } from "next/image";
import cloudinaryLoader from "@/lib/cloudinary-loader";

export default function OptimizedImage(props: ImageProps) {
  if (typeof props.src === "string" && props.src.trim() === "") return null;
  const cloudinary = typeof props.src === "string" && props.src.startsWith("https://res.cloudinary.com/") && props.src.includes("/image/upload/");
  return <Image {...props} alt={props.alt} loader={props.loader ?? (cloudinary ? cloudinaryLoader : undefined)} />;
}
