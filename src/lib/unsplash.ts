import { createApi } from 'unsplash-js';

// The API key should be placed in `.env.local`
const accessKey = process.env.UNSPLASH_ACCESS_KEY || '';

export const unsplash = createApi({
  accessKey,
});

export interface MoodImage {
  id: string;
  url: string;
  author: string;
  authorUrl: string;
  width: number;
  height: number;
}

export async function searchImages(query: string, count: number): Promise<MoodImage[]> {
  if (!accessKey) {
    throw new Error('UNSPLASH_ACCESS_KEY is not defined in environment variables');
  }

  const result = await unsplash.search.getPhotos({
    query,
    perPage: count,
    // By providing no orientation, we let Unsplash return mixed, but we can also hardcode 'landscape' 
    // for standard 4:3 ratios. Let's omit so we have broader results.
  });

  if (result.errors) {
    throw new Error(result.errors.join(', '));
  }

  const photos = result.response?.results || [];

  return photos.map(photo => ({
    id: String(photo.id),
    url: String(photo.urls.regular), // Regular usually returns ~1080 width, which is perfect for 1200x900 processing
    author: String(photo.user.name),
    authorUrl: String(photo.user.links.html),
    width: Number(photo.width),
    height: Number(photo.height),
  }));
}
