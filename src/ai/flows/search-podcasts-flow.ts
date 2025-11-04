

'use server';
/**
 * @fileOverview A flow for searching podcast episodes.
 *
 * - searchPodcastEpisodes - A function that searches for podcast episodes.
 * - getPodcastEpisodeDetails - A function that gets detailed information for a single episode.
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
    kind: string;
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

export async function getPodcastEpisodeDetails(
  trackId: number
): Promise<PodcastEpisode | null> {
  if (!trackId) {
    return null;
  }

  const url = new URL('https://itunes.apple.com/lookup');
  url.searchParams.append('id', trackId.toString());
  url.searchParams.append('entity', 'podcastEpisode');


  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error('iTunes Lookup API response not ok:', response.statusText);
      return null;
    }
    const data = await response.json();

    if (data.resultCount === 0) {
      return null;
    }

    // Find the result that is explicitly a 'podcast-episode'
    const result: ItunesResult | undefined = data.results.find(
      (r: ItunesResult) => r.kind === 'podcast-episode'
    );

    if (!result) {
        return null;
    }


    const episodeDetails: PodcastEpisode = {
      trackId: result.trackId,
      podcastName: result.collectionName,
      episodeTitle: result.trackName,
      artworkUrl: result.artworkUrl600,
      releaseDate: result.releaseDate,
      duration: result.trackTimeMillis,
      episodeUrl: result.episodeUrl,
      description: result.description,
    };

    return episodeDetails;
  } catch (error) {
    console.error('Failed to fetch from iTunes Lookup API:', error);
    return null;
  }
}


