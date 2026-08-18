import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';

export async function GET(
  request: Request,
  { params }: { params: { slug: string[] } }
) {
  const slug = params.slug;

  if (!slug || !Array.isArray(slug) || slug.length === 0) {
    return new NextResponse('Invalid file path', { status: 400 });
  }

  // Join the slug parts to form the relative file path
  const filename = slug.join('/');

  // Prevent directory traversal
  if (filename.includes('..')) {
      return new NextResponse('Invalid path', { status: 400 });
  }

  // Construct a safe path to the file within the `src/audios` directory
  const filePath = path.join(process.cwd(), 'src', 'audios', filename);

  try {
    const fileBuffer = await fs.readFile(filePath);
    
    // Determine content type based on extension
    let contentType = 'application/octet-stream';
    if (filename.endsWith('.mp3')) {
        contentType = 'audio/mpeg';
    } else if (filename.endsWith('.wav')) {
        contentType = 'audio/wav';
    }

    return new Response(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileBuffer.length.toString(),
      },
    });

  } catch (error: any) {
    if (error.code === 'ENOENT') {
      // File not found
      return new NextResponse(`File not found: ${filename}`, { status: 404 });
    }
    // Other errors
    console.error(`Error reading audio file ${filename}:`, error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
