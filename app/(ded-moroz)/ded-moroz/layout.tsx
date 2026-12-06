import type { Metadata } from "next";
import { NEW_YEAR_VIDEO_GREETING_ID, newYearProgram } from "@/data/new-year";
import { createNewYearProgramMetadata } from "@/lib/new-year-seo";
import { SITE_URL } from "@/lib/seo";

export function generateMetadata(): Metadata {
  const program = newYearProgram(NEW_YEAR_VIDEO_GREETING_ID);
  if (!program) return {};

  const { openGraph, twitter } = createNewYearProgramMetadata(program, "ru");
  return { metadataBase: new URL(SITE_URL), openGraph, twitter };
}

export default function GreetingPreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
