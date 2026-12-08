export function ComingSoon({ title, stage, what }: { title: string; stage: number; what: string }) {
  return (
    <section>
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      <div className="mt-6 rounded-lg border border-dashed border-neutral-300 bg-white p-6">
        <p className="font-semibold">Este módulo será entregue na Etapa {stage}.</p>
        <p className="mt-1 text-sm text-neutral-600">{what}</p>
      </div>
    </section>
  );
}
