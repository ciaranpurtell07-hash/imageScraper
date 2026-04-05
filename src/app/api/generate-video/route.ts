import { NextResponse } from 'next/server';
import { createTempWorkspace, cleanupWorkspace, downloadAndProcessImage } from '@/lib/image-processing';
import { generateVideo } from '@/lib/video-generation';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
  let workspacePath = '';

  try {
    const body = await request.json();
    // Default to 4:3 1200x900
    const { images, durationPerImage = 0.5, resolution = { width: 1200, height: 900 }, iterations = 1 } = body;

    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: 'Please provide an array of selected images' }, { status: 400 });
    }

    const sessionId = uuidv4();
    workspacePath = await createTempWorkspace(sessionId);

    // Execute concurrent image downloads and center crops
    const imageFiles: string[] = [];
    const downloadPromises = images.map(async (img: any, index: number) => {
      // Zero-padded index to ensure alphabetical sort works reliably
      const paddedIndex = String(index).padStart(4, '0');
      const filename = `image-${paddedIndex}.jpg`;
      const outputPath = path.join(workspacePath, filename);
      
      await downloadAndProcessImage(
        img.url, 
        outputPath, 
        resolution.width, 
        resolution.height
      );
      
      imageFiles.push(filename);
    });

    await Promise.all(downloadPromises);

    // Promise.all finishes indiscriminately; we MUST sort to maintain the requested sequence
    imageFiles.sort();

    // Generate FFmpeg video
    const videoPath = await generateVideo({
      workspacePath,
      imageFiles,
      durationPerImage,
      outputResolution: resolution,
      iterations
    });

    // Read generated mp4
    const videoBuffer = fs.readFileSync(videoPath);
    
    // Clean up temporary workspace 
    await cleanupWorkspace(workspacePath);

    // Return the video as a playable/downloadable Blob
    return new Response(videoBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        // Optional: inline disposition makes it streamable/playable directly in a browser tag
        'Content-Disposition': `inline; filename="mood-board-${sessionId}.mp4"`,
      },
    });

  } catch (error: any) {
    console.error('Error generating video:', error);
    
    if (workspacePath) {
      // Ensure we don't leak temp gigabytes on crashes
      await cleanupWorkspace(workspacePath).catch(console.error);
    }
    
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
