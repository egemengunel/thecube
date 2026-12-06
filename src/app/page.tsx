import Link from "next/link";

export default function Landing() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <p className="mb-6 text-xs uppercase tracking-[0.3em] text-dusk-500">Bir hayal oyunu</p>

      <h1 className="font-serif text-6xl font-medium leading-none text-dusk-900">Küp Testi</h1>

      <p className="mt-6 font-serif text-xl text-dusk-800">
        1995&apos;te çıkan bir kitabın hayal oyunu.
      </p>

      <p className="mt-8 text-[15px] leading-relaxed text-dusk-800/90">
        Bir çölde yürüyeceksin. Gördüklerini kendi sözlerinle anlatacaksın, yapay zekâ da
        hayalini sahne sahne çizecek. Sonunda, anlattıklarına dair kısa ve yumuşak bir yansıma
        okuyacaksın.
      </p>

      <div className="mt-8 rounded-2xl border border-dusk-200 bg-white/50 px-5 py-4 text-sm leading-relaxed text-dusk-800">
        <strong className="font-semibold">Bu bilimsel bir test değil.</strong> Kendine bakmak
        için bir hayal oyunu; cevapların doğru ya da yanlış olmaz.
      </div>

      <Link
        href="/play"
        className="mt-10 inline-flex w-full items-center justify-center rounded-full bg-dusk-800 px-8 py-4 text-base font-medium text-dusk-50 transition hover:bg-dusk-900 active:scale-[0.98]"
      >
        Başla
      </Link>
      <p className="mt-3 text-xs text-dusk-500">Yaklaşık 10 dakika sürer</p>

      <p className="mt-12 text-xs leading-relaxed text-dusk-500">
        Rivayete göre Doğu Avrupa kahvehanelerinde oynanan bir oyundan esinlenildi.
      </p>
    </main>
  );
}
