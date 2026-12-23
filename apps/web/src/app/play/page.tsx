import type { Metadata } from "next";
import { GameApp } from "@/game/ui/GameApp";

export const metadata: Metadata = { title: "Play · The Great Indian Auto Chaos" };

export default async function PlayPage({ searchParams }: PageProps<"/play">) {
  const { road, dev } = await searchParams;
  return <GameApp road={typeof road === "string" ? road.toUpperCase() : null} dev={dev === "1"} />;
}
