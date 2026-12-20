import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  description:
    "Ask the LOOPWISE assistant about waste categories, pickup steps, fees, payments and recycling.",
};

export default function AssistantLayout({ children }: { children: React.ReactNode }) {
  return children;
}
