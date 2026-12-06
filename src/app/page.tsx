// Placeholder landing — Dev B owns this page and replaces it.
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-black p-8 text-center text-white">
      <h1 className="font-serif text-4xl">Küp</h1>
      <p className="max-w-sm text-white/80">
        Küçük bir kendini keşfetme araştırması. Bilimsel bir test değil.
      </p>
      <Link href="/play" className="rounded-full bg-white px-6 py-3 text-sm font-medium text-black">
        Başla
      </Link>
    </main>
  );
}
