

'use server';
/**
 * @fileOverview A flow for searching podcast episodes.
 *
 * - searchPodcastEpisodes - A function that searches for podcast episodes.
 * - PodcastSearchInput - The input type for the search function.
 * - PodcastEpisode - The type for a single podcast episode result.
 */

import { z } from 'zod';
import { PodcastEpisodeSchema } from './schemas';
import type { PodcastEpisode } from '@/lib/types';

const PodcastSearchInputSchema = z.object({
  query: z.string().describe('The search query for podcast episodes.'),
});
export type PodcastSearchInput = z.infer<typeof PodcastSearchInputSchema>;

const PodcastSearchOutputSchema = z.array(PodcastEpisodeSchema);
export type PodcastSearchOutput = z.infer<typeof PodcastSearchOutputSchema>;

interface ItunesResult {
    trackId: number;
    collectionName: string;
    trackName: string;
    artworkUrl600: string;
    // Fields for details page
    releaseDate: string;
    trackTimeMillis: number;
    episodeUrl: string;
    description: string;
}

export async function searchPodcastEpisodes(
  input: PodcastSearchInput
): Promise<PodcastEpisode[]> {
  const { query } = input;
  
  if (!query) {
      return [];
  }

  const url = new URL('https://itunes.apple.com/search');
  url.searchParams.append('term', query);
  url.searchParams.append('media', 'podcast');
  url.searchParams.append('entity', 'podcastEpisode');
  url.searchParams.append('limit', '20');

  try {
    const response = await fetch(url);
    if (!response.ok) {
        console.error('iTunes API response not ok:', response.statusText);
        return [];
    }
    const data = await response.json();

    const mappedResults: PodcastEpisode[] = data.results.map((result: ItunesResult) => ({
        trackId: result.trackId,
        podcastName: result.collectionName,
        episodeTitle: result.trackName,
        artworkUrl: result.artworkUrl600,
    }));
    
    return mappedResults;

  } catch (error) {
    console.error('Failed to fetch from iTunes API:', error);
    return [];
  }
}
