export interface ISectionPageProps {
  title: string;
  description?: string;
}

export function SectionPage({ title, description }: ISectionPageProps) {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-slate-100">{title}</h1>
      {description != null && description !== "" && (
        <p className="mt-2 text-slate-400">{description}</p>
      )}
      <p className="mt-6 text-sm text-slate-500">
        Módulo en construcción — conecta aquí tablas y formularios con los
        endpoints de <code className="text-slate-400">src/api/endpoints/</code>.
      </p>
    </div>
  );
}
