import Link from "next/link";
export default function NoEncontrado() {
  return (
    <div className="space-y-3 text-center">
      <h1 className="titulo">Página no encontrada</h1>
      <Link href="/inicio" className="btn-primario">Volver al inicio</Link>
    </div>
  );
}
