/**
 * Cria (ou redefine a senha de) uma usuária do painel.
 *
 *   npm run create-owner -- --email carmen@exemplo.com --name "Carmen"
 *   npm run create-owner -- --email equipe@exemplo.com --name "Equipe" --role admin
 *
 * A senha é pedida no terminal (sem aparecer na tela) ou lida de OWNER_PASSWORD.
 * Nunca coloque a senha no código ou em arquivos versionados.
 */
import readline from "node:readline";
import { closeDb, getDb } from "../src/server/db";
import { hashPassword, passwordProblems } from "../src/server/password";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    let muted = false;
    out._writeToOutput = (s: string) => {
      if (!muted) out.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  });
}

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  const name = arg("name")?.trim() || "Carmella";
  const role = arg("role") === "admin" ? "admin" : "owner";
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error('Uso: npm run create-owner -- --email voce@exemplo.com --name "Seu nome" [--role admin]');
    process.exit(1);
  }
  let password = process.env.OWNER_PASSWORD ?? "";
  if (!password) {
    if (!process.stdin.isTTY) {
      console.error("Defina OWNER_PASSWORD ou rode em um terminal interativo.");
      process.exit(1);
    }
    password = await askHidden("Senha (mín. 10 caracteres, letras e números): ");
    const again = await askHidden("Repita a senha: ");
    if (password !== again) {
      console.error("As senhas não conferem.");
      process.exit(1);
    }
  }
  const problem = passwordProblems(password);
  if (problem) {
    console.error(problem);
    process.exit(1);
  }
  const hash = await hashPassword(password);
  const db = await getDb();
  const existing = await db.get<{ id: number }>("SELECT id FROM users WHERE lower(email) = ?", email);
  if (existing) {
    await db.run("UPDATE users SET password_hash = ?, name = ?, role = ? WHERE id = ?", hash, name, role, existing.id);
    await db.run("DELETE FROM sessions WHERE user_id = ?", existing.id);
    console.log(`Senha redefinida para ${email}.`);
  } else {
    await db.run("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)", email, name, hash, role);
    console.log(`Usuária criada: ${email} (${role === "owner" ? "proprietária" : "equipe"}). Entre em /admin/login.`);
  }
}

main().finally(closeDb);
