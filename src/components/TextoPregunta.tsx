/** Muestra el enunciado respetando párrafos y tablas sencillas en formato | a | b |. */
export default function TextoPregunta({ texto }: { texto: string }) {
  const bloques = texto.split(/\n\n+/);
  return (
    <div className="space-y-3 leading-relaxed">
      {bloques.map((b, i) => {
        const lineas = b.split("\n");
        if (lineas.length > 1 && lineas.every((l) => l.trim().startsWith("|"))) {
          const filas = lineas
            .filter((l) => !/^\|\s*-+/.test(l.trim()))
            .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
          const [cab, ...cuerpo] = filas;
          return (
            <div key={i} className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>{cab.map((c, j) => <th key={j} className="border border-linea bg-stone-50 px-2 py-1 text-left">{c}</th>)}</tr>
                </thead>
                <tbody>
                  {cuerpo.map((f, k) => (
                    <tr key={k}>{f.map((c, j) => <td key={j} className="border border-linea px-2 py-1">{c}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        const cita = b.trim().startsWith("«");
        return (
          <p key={i} className={`whitespace-pre-line ${cita ? "rounded-xl bg-stone-50 p-3 text-[15px]" : ""}`}>{b}</p>
        );
      })}
    </div>
  );
}
