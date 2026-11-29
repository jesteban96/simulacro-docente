import FormEntrar from "./FormEntrar";

export const metadata = { title: "Entrar" };

export default function Entrar() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="titulo">Entrar o crear cuenta</h1>
      <p className="text-suave">Te enviamos un código a tu correo. No necesitas contraseña.</p>
      <FormEntrar />
    </div>
  );
}
