import { useEffect, useRef, useState } from 'react';

const baseUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export function spotPath(id: string) {
  return '/spots/' + encodeURIComponent(id);
}

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;

  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(baseUrl + path, options);
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new ApiError('Нет связи с сервером. Проверьте подключение и попробуйте снова.', 0);
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => {
    throw new ApiError('Сервер вернул нечитаемый ответ. Попробуйте ещё раз.', response.status);
  });
  if (!response.ok) {
    throw new ApiError(body?.message || 'Не удалось выполнить запрос.', response.status, body?.fields);
  }
  return body as T;
}

type Result<T> = { data: T; error?: never } | { data?: never; error: ApiError };

export function useResource<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const [snapshot, setSnapshot] = useState<{ path: string; attempt: number; result: Result<T> }>();

  useEffect(() => {
    const controller = new AbortController();
    request<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setSnapshot({ path, attempt, result: { data } });
      },
      (error: ApiError) => {
        if (!controller.signal.aborted) setSnapshot({ path, attempt, result: { error } });
      },
    );
    return () => controller.abort();
  }, [path, attempt]);

  const result = snapshot?.path === path && snapshot.attempt === attempt ? snapshot.result : undefined;
  return { result, retry: () => setAttempt((value) => value + 1) };
}

export function useMutation() {
  const controller = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  useEffect(() => () => controller.current?.abort(), []);

  async function run<T>(path: string, method: 'POST' | 'PUT' | 'DELETE', value?: unknown) {
    if (controller.current) return;
    const next = new AbortController();
    controller.current = next;
    setPending(true);
    try {
      const data = await request<T>(path, {
        method,
        signal: next.signal,
        ...(value === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) }),
      });
      if (!next.signal.aborted) return { data };
    } catch (error) {
      if (!next.signal.aborted) throw error;
    } finally {
      if (!next.signal.aborted) {
        controller.current = null;
        setPending(false);
      }
    }
  }
  return { pending, run };
}
