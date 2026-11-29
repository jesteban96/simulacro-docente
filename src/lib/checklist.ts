export type ItemChecklist = {
  id: number;
  bloque: "documentos" | "inscripcion";
  texto: string;
  ayuda: string | null;
  tipos: string[] | null;
  opcional: boolean;
  orden: number;
};
export type EstadoItem = "pendiente" | "lo_tengo" | "subido_simo";

export function itemsAplicables(items: ItemChecklist[], tipo: string | undefined) {
  return items.filter((i) => !i.tipos || (tipo && i.tipos.includes(tipo)));
}

/** Avance: "Lo tengo" vale 50 %, "Subido a SIMO" 100 %. Los opcionales no restan si están pendientes. */
export function avanceChecklist(items: ItemChecklist[], estados: Record<number, EstadoItem>) {
  const valor = (e?: EstadoItem) => (e === "subido_simo" ? 1 : e === "lo_tengo" ? 0.5 : 0);
  const cuentan = items.filter((i) => !i.opcional || (estados[i.id] && estados[i.id] !== "pendiente"));
  if (cuentan.length === 0) return 0;
  const suma = cuentan.reduce((s, i) => s + valor(estados[i.id]), 0);
  return Math.round((suma / cuentan.length) * 100);
}
