interface IAboutProps {
  title?: string;
  description?: string;
}

export function About({ title = "Sobre nosotros", description }: IAboutProps): JSX.Element {
  if (description == null || description.trim() === "") {
    return <></>;
  }

  return (
    <section className="border-t border-slate-800/80 bg-slate-950/50 px-4 py-14 sm:py-16" id="about">
      <div className="mx-auto max-w-3xl">
        <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h2>
        <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-300 sm:text-lg">
          {description}
        </p>
      </div>
    </section>
  );
}
