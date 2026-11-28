import TournamentApp from "@/components/TournamentApp";
import { Analytics } from "@vercel/analytics/next";

export default function Home() {
  return (
    <>
      <TournamentApp />
      <Analytics />
    </>
  );
}
