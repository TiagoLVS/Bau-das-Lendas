// Mesmo cliente para React e scripts estáticos; tokens ficam apenas no cookie HttpOnly.
// Em produção encaminhe /api ao FastAPI no mesmo domínio.
// `data`: corpo JSON do erro (ex.: code/next_draw_at da cota diária); `retryAfter`: segundos do
// cabeçalho Retry-After (429). Nenhuma repetição automática é feita aqui.
export class ApiError extends Error {
  constructor(message, status, data = null, retryAfter = null) {
    super(message); this.status = status; this.data = data; this.retryAfter = retryAfter;
  }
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
      const message = typeof body?.detail === 'string' ? body.detail
        : response.status === 422 ? 'Confira os dados informados.'
        : response.status === 413 ? 'Requisição grande demais.' : 'Serviço indisponível. Tente novamente.';
      const espera = Number(response.headers.get('Retry-After'));
      throw new ApiError(message, response.status, body, Number.isFinite(espera) && espera > 0 ? espera : null);
    }
    if (!body) throw new ApiError('Resposta inválida da API.', 503);
    return body;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('Não foi possível acessar a API. Confira a conexão e tente novamente.', 0);
  } finally { clearTimeout(timer); }
}
