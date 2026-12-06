import type { Metadata } from "next";
import { PlayScreen } from "@/components/flow/PlayScreen";

export const metadata: Metadata = { title: "Küp" };

export default function PlayPage() {
  return <PlayScreen />;
}
