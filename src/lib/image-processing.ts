import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import os from 'os';

export async function createTempWorkspace(sessionId: string): Promise<string> {
  const tmpDir = os.tmpdir();
  const workspacePath = path.join(tmpDir, `mood-board-${sessionId}`);
  
  if (!fs.existsSync(workspacePath)) {
    fs.mkdirSync(workspacePath, { recursive: true });
  }
  
  return workspacePath;
}

export async function cleanupWorkspace(workspacePath: string) {
  if (fs.existsSync(workspacePath)) {
    fs.rmSync(workspacePath, { recursive: true, force: true });
  }
}

export async function downloadAndProcessImage(
  url: string,
  outputPath: string,
  targetWidth: number,
  targetHeight: number
): Promise<void> {
  // 1. Download image
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download image from ${url} (Status: ${response.status})`);
  }
  
  // Convert response to buffer
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // 2. Crop/Resize image with Sharp
  // Sharp's `cover` resize mode flawlessly center-crops excess dimensions.
  await sharp(buffer)
    .resize({
      width: targetWidth,
      height: targetHeight,
      fit: 'cover',
      position: 'centre' // center crop is the default for cover, but explicit is good
    })
    // Ensuring everything is JPEG minimizes complexities with FFmpeg
    .jpeg({ quality: 90 }) 
    .toFile(outputPath);
}
