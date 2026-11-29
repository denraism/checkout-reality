import type { Metadata } from "next";
import { Leaderboard } from "@/components/leaderboard";

export const metadata: Metadata = { title: "Flex Leaderboard" };

export default function LeaderboardPage() {
  return <Leaderboard />;
}
