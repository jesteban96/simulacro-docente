import FormEntrar from "./FormEntrar";

export const metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const errorInicial =
    error === "enlace" ? "El enlace no es válido o ya venció. Pide un código nuevo y escríbelo aquí." : "";
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="titulo">Entrar o crear cuenta</h1>
      <p className="text-suave">Te enviamos un código a tu correo. No necesitas contraseña.</p>
      <FormEntrar errorInicial={errorInicial} />
    </div>
  );
}
