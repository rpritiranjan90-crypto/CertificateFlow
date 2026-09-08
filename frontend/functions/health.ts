interface PagesFunctionContext {
  request: Request;
}

export const onRequest = async (context: PagesFunctionContext): Promise<Response> => {
  const url = new URL(context.request.url);
  const targetUrl = `https://certificateflow-api.onrender.com/health${url.search}`;

  const requestHeaders = new Headers(context.request.headers);
  requestHeaders.set('Host', 'certificateflow-api.onrender.com');

  return fetch(targetUrl, {
    method: context.request.method,
    headers: requestHeaders,
  });
};
