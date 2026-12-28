const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
const TOKEN_KEY = "terabits_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

/** Erro com mensagem pronta para mostrar na tela. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : "Algo deu errado. Tente novamente.";

/** A API responde erros como { message: string | string[] }. */
async function readError(response: Response): Promise<string> {
  if (response.status === 429) {
    return "Muitas tentativas. Aguarde um minuto e tente de novo.";
  }
  const body = await response.json().catch(() => null);
  const message = body?.message;
  if (Array.isArray(message)) return message.join(" ");
  return typeof message === "string" ? message : `Erro na API: ${response.status}`;
}

interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** false nas rotas públicas (login e cadastro): não envia o token. */
  auth?: boolean;
}

export async function apiFetch<T>(
  endpoint: string,
  { method = "GET", body, auth = true }: ApiOptions = {}
): Promise<T> {
  const token = auth ? getToken() : null;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Não foi possível conectar à API. Verifique se o backend está no ar.");
  }

  if (!response.ok) {
    const message = await readError(response);
    if (auth && response.status === 401) {
      // Token ausente ou expirado: volta para o login.
      clearToken();
      window.location.replace("/login");
    }
    throw new ApiError(response.status, message);
  }

  // 204 (ex.: DELETE) não tem corpo.
  if (response.status === 204) return undefined as T;
  return response.json();
}
