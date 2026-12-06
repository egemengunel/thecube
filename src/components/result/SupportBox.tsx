// TODO(therapist): final wording comes from the therapist. Placeholder keeps the structure.
export function SupportBox() {
  return (
    <aside
      role="note"
      className="mx-6 rounded-3xl border border-dusk-300 bg-dusk-100 p-6 text-dusk-900"
    >
      <h2 className="font-serif text-2xl">Yalnız değilsin</h2>
      <p className="mt-3 text-[15px] leading-relaxed">
        Yazdıklarında seni zorlayan bir şeyler olabilir. Bunu biriyle paylaşmak iyi gelebilir;
        güvendiğin biriyle ya da bir uzmanla konuşmayı düşünebilirsin.
      </p>
      <p className="mt-3 text-[15px] leading-relaxed">
        Kendine zarar verme düşüncen varsa ya da acil bir durumdaysan hemen{" "}
        <a href="tel:112" className="font-semibold underline">
          112
        </a>
        &apos;yi ara.
      </p>
    </aside>
  );
}
