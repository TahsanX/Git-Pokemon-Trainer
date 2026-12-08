import "server-only";
import { assembleCard } from "./assemble";
import { fetchProfile } from "./github";
import type { TrainerCard } from "./types";

/** The one call a page makes: username in, finished trainer card out. */
export async function buildCard(login: string): Promise<TrainerCard> {
  return assembleCard(await fetchProfile(login));
}
