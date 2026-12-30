import { ForgotForm } from "./forgot-form";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <h1 className="text-2xl">Lupa password</h1>
      <ForgotForm />
    </main>
  );
}
