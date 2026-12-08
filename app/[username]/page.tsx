import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrainerView } from "@/components/TrainerView";
import { buildCard } from "@/lib/card";
import { GitHubError } from "@/lib/github";

export const revalidate = 21600; // six hours

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `${username} — GitDex`,
    description: `${username}'s GitHub history, read as a Pokémon trainer card.`,
  };
}

export default async function TrainerPage({ params }: Props) {
  const { username } = await params;

  try {
    const card = await buildCard(username);
    return <TrainerView card={card} />;
  } catch (err) {
    if (err instanceof GitHubError && err.kind === "not-found") notFound();
    throw err;
  }
}
