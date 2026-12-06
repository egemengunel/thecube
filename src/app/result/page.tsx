// Placeholder — Dev B owns this page and replaces it.
import Link from "next/link";

export default function ResultPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-black p-8 text-center text-white">
      <p className="font-serif text-2xl">Sonuçlar burada olacak.</p>
      <p className="text-sm text-white/60">Dev B bu sayfayı yapıyor. Cevapların tarayıcıda kaydedildi.</p>
      <Link href="/play" className="underline">Oynamaya dön</Link>
    </main>
  );
}
