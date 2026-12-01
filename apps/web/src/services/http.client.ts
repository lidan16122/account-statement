/** A text response with its headers (lower-case names). */
export interface HttpTextResponse {
  readonly body: string;
  readonly headers: Readonly<Record<string, string | undefined>>;
}

/** The HTTP operations feature services need; services depend on this, not on Axios. */
export interface HttpClient {
  /** POST a multipart form and read the response as text. Rejects with ApiError. */
  postForm(path: string, form: FormData, signal?: AbortSignal): Promise<HttpTextResponse>;
}
