import { AVISO_CORTO } from "@/lib/aviso";

export default function AvisoBreve({ texto = AVISO_CORTO }: { texto?: string }) {
  return (
    <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
      {texto}
    </p>
  );
}
