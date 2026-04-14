interface IFooterProps {
  storeName: string;
  merchantName: string;
  year: number;
}

export function Footer({ storeName, merchantName, year }: IFooterProps): JSX.Element {
  return (
    <footer className="border-t border-slate-800/90 bg-slate-950 px-4 py-10">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 text-center text-sm text-slate-500 sm:flex-row sm:text-left">
        <p>
          © {year} {storeName}
          {merchantName !== "" ? (
            <>
              {" "}
              · <span className="text-slate-600">{merchantName}</span>
            </>
          ) : null}
        </p>
        <p className="text-slate-600">Powered by Gym Platform</p>
      </div>
    </footer>
  );
}
