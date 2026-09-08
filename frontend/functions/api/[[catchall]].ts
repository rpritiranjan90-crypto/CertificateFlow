interface PagesFunctionContext {
  request: Request;
}

export const onRequest = async (context: PagesFunctionContext): Promise<Response> => {
  const url = new URL(context.request.url);
  const targetUrl = `https://certificateflow-api.onrender.com${url.pathname}${url.search}`;

  const requestHeaders = new Headers(context.request.headers);
  requestHeaders.set('Host', 'certificateflow-api.onrender.com');

  const requestInit: RequestInit = {
    method: context.request.method,
    headers: requestHeaders,
    redirect: 'follow',
  };

  if (context.request.method !== 'GET' && context.request.method !== 'HEAD') {
    requestInit.body = context.request.body;
    // @ts-ignore
    requestInit.duplex = 'half';
  }

  return fetch(targetUrl, requestInit);
};
