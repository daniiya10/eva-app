import { createClient } from "@supabase/supabase-js";

// Precisa ser lido ANTES de criar o cliente, que limpa o endereço depois de ler o link do e-mail.
export const IS_RECOVERY =
  typeof window !== "undefined" && /type=recovery/.test(window.location.hash + window.location.search);

// A chave publicável é pública por projeto. Quem protege os dados são as regras (RLS) do banco.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string
);
