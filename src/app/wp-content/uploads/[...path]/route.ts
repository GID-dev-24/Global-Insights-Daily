import { NextResponse, type NextRequest } from 'next/server';
import { isWordPressConfigured, wpFetchUploadMedia } from '@/lib/wordpress/client';
import { validateUploadPathSegments } from '@/lib/wordpress/media-proxy';

async function handleMediaRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
  method: 'GET' | 'HEAD',
): Promise<NextResponse> {
  // Disallow arbitrary query-string cache busting against origin.
  if (req.nextUrl.search) {
    return new NextResponse('Bad Request', {
      status: 400,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const { path: segments } = await context.params;
  const validation = validateUploadPathSegments(segments);
  if (!validation.valid) {
    return new NextResponse('Bad Request', {
      status: 400,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  if (!isWordPressConfigured()) {
    return new NextResponse('Service Unavailable', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const result = await wpFetchUploadMedia(validation.encodedPath, method);
  if (!result.ok) {
    return new NextResponse(result.status === 404 ? 'Not Found' : 'Bad Gateway', {
      status: result.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const headers = new Headers({
    'Content-Type': result.contentType,
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox;",
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
  });

  if (result.contentLength !== null) {
    headers.set('Content-Length', String(result.contentLength));
  }
  if (result.etag) {
    headers.set('ETag', result.etag);
  }
  if (result.lastModified) {
    headers.set('Last-Modified', result.lastModified);
  }

  if (method === 'HEAD') {
    return new NextResponse(null, { status: 200, headers });
  }

  const bodyBytes = result.bytes ?? new Uint8Array(0);
  const bodyBuffer = bodyBytes.buffer.slice(
    bodyBytes.byteOffset,
    bodyBytes.byteOffset + bodyBytes.byteLength,
  ) as ArrayBuffer;

  return new NextResponse(bodyBuffer, {
    status: 200,
    headers,
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  return handleMediaRequest(req, context, 'GET');
}

export async function HEAD(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  return handleMediaRequest(req, context, 'HEAD');
}
