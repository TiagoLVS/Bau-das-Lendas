// Mesmo cliente para React e scripts estáticos; tokens ficam apenas no cookie HttpOnly.
// Em produção encaminhe /api ao FastAPI no mesmo domínio.
// `data`: corpo JSON do erro (ex.: code/next_draw_at da cota diária); `retryAfter`: segundos do
// cabeçalho Retry-After (429). Nenhuma repetição automática é feita aqui.
export class ApiError extends Error {
  constructor(message, status, data = null, retryAfter = null) {
    super(message); this.status = status; this.data = data; this.retryAfter = retryAfter;
  }
}

// Retry-After em segundos ("120") ou data HTTP ("Wed, 21 Oct 2026 07:28:00 GMT"); inválido = null.
export function segundosDeEspera(valor, agora = Date.now()) {
  if (!valor) return null;
  const texto = String(valor).trim();
  if (/^\d+$/.test(texto)) { const n = Number(texto); return n > 0 ? n : null; }
  const data = Date.parse(texto);
  if (!Number.isFinite(data)) return null;
  const segundos = Math.ceil((data - agora) / 1000);
  return segundos > 0 ? segundos : null;
}

export async function api(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`/api${path}`, {
      ...options, credentials: 'include', signal: controller.signal,
      headers: { 'X-Bau-Request': '1', ...options.headers },
    });
    if (response.status === 204) return null;
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      // 401 numa rota que exige sessão = sessão revogada/expirada: avisa a página para limpar
      // os dados da conta (o login/cadastro e a própria consulta /auth/me não disparam).
      if (response.status === 401 && !/^\/auth\/(me|login|register|password\/)/.test(path)) {
        globalThis.dispatchEvent?.(new Event('bau-sessao-perdida'));
      }
      // 429 pode vir do proxy (ex.: nginx) em HTML, sem o JSON da API: mensagem própria.
      const message = typeof body?.detail === 'string' ? body.detail
        : response.status === 422 ? 'Confira os dados informados.'
        : response.status === 429 ? 'Muitas tentativas seguidas. Por segurança, aguarde um pouco e tente novamente.'
        : response.status === 413 ? 'Requisição grande demais.' : 'Serviço indisponível. Tente novamente.';
      throw new ApiError(message, response.status, body, segundosDeEspera(response.headers.get('Retry-After')));
    }
    if (!body) throw new ApiError('Resposta inválida da API.', 503);
    return body;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('Não foi possível acessar a API. Confira a conexão e tente novamente.', 0);
  } finally { clearTimeout(timer); }
}
