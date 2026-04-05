import ffmpeg from 'fluent-ffmpeg';
import installer from '@ffmpeg-installer/ffmpeg';
import path from 'path';
import fs from 'fs';

// Set the path to the statically linked ffmpeg binary
if (installer && installer.path) {
  ffmpeg.setFfmpegPath(installer.path);
}

export interface VideoConfig {
  workspacePath: string; // The temp directory where processed images are
  imageFiles: string[]; // Array of filenames (e.g. ['image-0.jpg', 'image-1.jpg'])
  durationPerImage: number; // e.g., 0.5 seconds
  outputResolution: { width: number; height: number }; // e.g., 1200x900
  iterations?: number; // How many times to loop the sequence
}

export async function generateVideo(
  config: VideoConfig,
  onProgress?: (percent: number) => void
): Promise<string> {
  const { workspacePath, imageFiles, durationPerImage, outputResolution, iterations = 1 } = config;
  const outputPath = path.join(workspacePath, 'output.mp4');

  return new Promise((resolve, reject) => {
    if (!imageFiles || imageFiles.length === 0) {
      return reject(new Error('No image files provided to video generator'));
    }

    // FFmpeg concat demuxer requires a list file
    const listFilePath = path.join(workspacePath, 'list.txt');
    
    // Create the looped sequence
    const loopedFiles: string[] = [];
    for (let i = 0; i < iterations; i++) {
      loopedFiles.push(...imageFiles);
    }
    
    // Each line should be formatted for the concat demuxer
    const listContent = loopedFiles.map(file => `file '${file}'\nduration ${durationPerImage}`).join('\n');
    
    // IMPORTANT: It's required to append the last file again without duration
    // so FFmpeg displays it for its designated duration properly before ending.
    const finalListContent = listContent + `\nfile '${loopedFiles[loopedFiles.length - 1]}'`;
    
    fs.writeFileSync(listFilePath, finalListContent);

    ffmpeg()
      .input(listFilePath)
      .inputOptions(['-f', 'concat', '-safe', '0'])
      .outputOptions([
        '-vsync', 'vfr', // Handle variable frame rate
        '-pix_fmt', 'yuv420p', // Crucial for wide playback compatibility in browsers
        '-c:v', 'libx264', // Encode as H.264
        // The images are already cropped to exactly these dimensions by Sharp, 
        // this is just to enforce the mp4 encoding container size.
        `-s`, `${outputResolution.width}x${outputResolution.height}` 
      ])
      .on('progress', (progress) => {
        if (onProgress && progress.percent) {
          onProgress(progress.percent);
        }
      })
      .on('end', () => {
        resolve(outputPath);
      })
      .on('error', (err) => {
        console.error('FFmpeg compilation error:', err);
        reject(err);
      })
      .save(outputPath);
  });
}
