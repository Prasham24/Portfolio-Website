import type { Metadata } from "next";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "./globals.css";
import { portfolio } from "@/data/portfolioData";

export const metadata: Metadata = { title: portfolio.name + " | " + portfolio.role, description: "Interactive 3D exhibition of furniture, architecture, product visualization and motion studies." };
export default function Layout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
