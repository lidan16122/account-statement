import axios, { type AxiosInstance } from 'axios';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/env.ts';
import { toApiError } from './api.error.ts';
import type { HttpClient, HttpTextResponse } from './http.client.ts';

/** The one Axios instance: base URL, timeout, and every failure turned into ApiError. */
const axiosInstance: AxiosInstance = axios.create({ baseURL: API_BASE_URL, timeout: REQUEST_TIMEOUT_MS });

/** HttpClient over Axios; the only module that talks to the network. */
class AxiosHttpClient implements HttpClient {
  constructor(private readonly instance: AxiosInstance) {}

  async postForm(path: string, form: FormData, signal?: AbortSignal): Promise<HttpTextResponse> {
    try {
      const response = await this.instance.post<string>(path, form, { responseType: 'text', ...(signal ? { signal } : {}) });
      return { body: response.data, headers: toHeaderRecord(response.headers) };
    } catch (error) {
      throw toApiError(error);
    }
  }
}

function toHeaderRecord(headers: object): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value === undefined ? undefined : String(value)]));
}

/** The app-wide HTTP client. */
export const apiClient: HttpClient = new AxiosHttpClient(axiosInstance);
