interface PagesFunctionContext {
  request: Request;
}

export const onRequest = async (context: PagesFunctionContext): Promise<Response> => {
  const url = new URL(context.request.url);
  const targetUrl = `https://certificateflow-api.onrender.com${url.pathname}${url.search}`;

  const requestHeaders = new Headers(context.request.headers);
  requestHeaders.set('Host', 'certificateflow-api.onrender.com');

  const clientIp = context.request.headers.get('cf-connecting-ip');
  if (clientIp) {
    requestHeaders.set('CF-Connecting-IP', clientIp);
    requestHeaders.set('X-Forwarded-For', clientIp);
  }

  // Clone request body if present so we can retry if needed
  let bodyBuffer: ArrayBuffer | null = null;
  if (context.request.method !== 'GET' && context.request.method !== 'HEAD') {
    bodyBuffer = await context.request.arrayBuffer();
  }

  const makeAttempt = async (): Promise<Response> => {
    const init: RequestInit = {
      method: context.request.method,
      headers: requestHeaders,
      redirect: 'follow',
    };
    if (bodyBuffer) {
      init.body = bodyBuffer;
      // @ts-ignore
      init.duplex = 'half';
    }
    return fetch(targetUrl, init);
  };

  let response: Response;
  try {
    response = await makeAttempt();
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        detail: 'The backend server is waking up from hibernation. Please wait 15-20 seconds and retry.',
        error: { code: 'SERVER_WAKING_UP', message: 'Backend is starting up.' },
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // If Render is in the middle of waking up from free-tier sleep, it returns 429 with 'hibernate-rate-limited'
  if (
    response.status === 429 &&
    response.headers.get('x-render-routing') === 'hibernate-rate-limited'
  ) {
    // Wait 3.5 seconds and retry once while the container boots
    await new Promise((resolve) => setTimeout(resolve, 3500));
    try {
      response = await makeAttempt();
    } catch {
      // Return friendly wakeup message if retry fails during boot
      return new Response(
        JSON.stringify({
          detail: 'The backend server is currently waking up from sleep. Please wait 15 seconds and try again.',
          error: { code: 'SERVER_WAKING_UP', message: 'Backend is starting up.' },
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (
      response.status === 429 &&
      response.headers.get('x-render-routing') === 'hibernate-rate-limited'
    ) {
      return new Response(
        JSON.stringify({
          detail: 'The backend server is currently waking up from sleep. Please wait 15 seconds and try again.',
          error: { code: 'SERVER_WAKING_UP', message: 'Backend is starting up.' },
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }

  return response;
};
