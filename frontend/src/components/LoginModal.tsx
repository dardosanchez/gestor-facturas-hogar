import { useState, type FormEvent } from 'react';
import { Lock, X, Loader2 } from 'lucide-react';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onLogin: (username: string, password: string) => Promise<void>;
}

export function LoginModal({ open, onClose, onLogin }: LoginModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await onLogin(username.trim(), password);
      setUsername('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border-2 border-slate-200 shadow-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">Modo Administrador</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-300 px-4 py-3 text-sm font-semibold text-rose-900">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="admin-user" className="block text-sm font-bold text-slate-800 mb-1">
              Usuario
            </label>
            <input
              id="admin-user"
              type="text"
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 px-3.5 py-2.5 text-base"
              placeholder="admin"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-sm font-bold text-slate-800 mb-1">
              Contraseña
            </label>
            <input
              id="admin-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 px-3.5 py-2.5 text-base"
              placeholder="••••••••"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border-2 border-slate-300 px-4 py-2.5 text-base font-bold text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-base font-bold text-white hover:bg-indigo-800 disabled:opacity-60"
            >
              {enviando && <Loader2 className="h-5 w-5 animate-spin" />}
              Ingresar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
