import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Waste categories & prices",
  description:
    "Browse the recyclable waste categories collected by LOOPWISE, accepted item examples and current per-kilogram prices.",
};

export default function WasteCategoriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
