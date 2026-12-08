import { TrainerView } from "@/components/TrainerView";
import { demoCard } from "@/lib/demo";

export const metadata = {
  title: "Demo — GitDex",
  description: "A finished GitDex trainer card, rendered from a frozen history.",
};

/** Works with no GitHub token, so the app can be seen before it is configured. */
export default function Demo() {
  return <TrainerView card={demoCard()} />;
}
