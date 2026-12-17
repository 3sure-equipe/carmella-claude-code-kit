"use server";

import { redirect } from "next/navigation";
import { getDb } from "../db";
import { clearAttempts, createSession, destroySession, isRateLimited, registerFailedAttempt, requireUser } from "../auth";
import { hashPassword, passwordProblems, verifyPassword } from "../password";

export type LoginState = { error?: string; email?: string };

// Hash fictício para igualar o tempo de resposta quando o e-mail não existe.
const DUMMY = "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$" + "A".repeat(86);

export async function loginAction(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (!email || !password) return { error: "Preencha e-mail e senha.", email };
  if (await isRateLimited(email)) {
    return { error: "Muitas tentativas. Aguarde 15 minutos e tente novamente.", email };
  }
  const user = await (await getDb()).get<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE lower(email) = ?",
    email,
  );
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY);
  if (!user || !ok) {
    await registerFailedAttempt(email);
    return { error: "E-mail ou senha incorretos.", email };
  }
  await clearAttempts(email);
  await createSession(user.id);
  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}

export type PasswordState = { error?: string; ok?: boolean };

export async function changePasswordAction(_: PasswordState, form: FormData): Promise<PasswordState> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  const db = await getDb();
  const row = (await db.get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id))!;
  if (!(await verifyPassword(current, row.password_hash))) return { error: "A senha atual não confere." };
  const problem = passwordProblems(next);
  if (problem) return { error: problem };
  if (next !== confirm) return { error: "A confirmação não é igual à nova senha." };
  await db.run("UPDATE users SET password_hash = ? WHERE id = ?", await hashPassword(next), user.id);
  // encerra as outras sessões e mantém a atual renovada
  await db.run("DELETE FROM sessions WHERE user_id = ?", user.id);
  await createSession(user.id);
  return { ok: true };
}
