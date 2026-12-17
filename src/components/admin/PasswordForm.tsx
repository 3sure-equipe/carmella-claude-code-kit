"use client";

import { useActionState } from "react";
import { changePasswordAction, type PasswordState } from "@/server/actions/auth";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="panel" style={{ maxWidth: 520 }}>
      <h2>Trocar senha</h2>
      {state.error ? (
        <div className="alert alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state.ok ? (
        <div className="alert alert-ok" role="status">
          Senha alterada. Outras sessões abertas foram encerradas.
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="current">Senha atual</label>
        <input id="current" name="current" type="password" className="input" autoComplete="current-password" required />
      </div>
      <div className="field">
        <label htmlFor="next">Nova senha</label>
        <input id="next" name="next" type="password" className="input" autoComplete="new-password" required minLength={10} aria-describedby="pw-hint" />
        <p className="hint" id="pw-hint">
          Pelo menos 10 caracteres, com letras e números.
        </p>
      </div>
      <div className="field">
        <label htmlFor="confirm">Repita a nova senha</label>
        <input id="confirm" name="confirm" type="password" className="input" autoComplete="new-password" required />
      </div>
      <button className="btn" disabled={pending}>
        {pending ? "Salvando…" : "Salvar nova senha"}
      </button>
    </form>
  );
}
