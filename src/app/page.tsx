import { readdirSync } from "node:fs";
import { join } from "node:path";
import { portfolio } from "@/data/portfolioData";
import Exhibition from "@/components/Exhibition";

export default function Home() {
  const videos = readdirSync(join(process.cwd(), "public", "videos"), {
    withFileTypes: true,
  })
    .filter((entry) => entry.isFile() && /\.mp4$/i.test(entry.name))
    .map((entry) => "/videos/" + entry.name);
  return <Exhibition works={portfolio.works} videos={videos} />;
}
