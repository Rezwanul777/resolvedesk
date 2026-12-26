export default function CustomerUnavailable({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6">
      <h1 className="text-xl font-bold text-slate-950">{title}</h1>
      <p className="text-sm leading-6 text-slate-600">{description}</p>
    </section>
  );
}
