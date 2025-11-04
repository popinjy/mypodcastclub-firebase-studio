

'use server';
/**
 * @fileOverview A flow for searching podcast episodes and shows.
 *
 * - searchPodcastShows - A function that searches for podcast shows.
 * - getEpisodesForShow - A function that gets all episodes for a given show ID.
 * - getPodcastEpisodeDetails - A function that gets detailed information for a single episode.
 * - PodcastSearchInput - The input type for the search function.
 * - PodcastEpisode - The type for a single podcast episode result.
 */

import { z } from 'zod';
import { PodcastEpisodeSchema } from './schemas';
import type { PodcastEpisode, PodcastShow } from '@/lib/types';

const PodcastSearchInputSchema = z.object({
  query: z.string().describe('The search query for podcast episodes.'),
});
export type PodcastSearchInput = z.infer<typeof PodcastSearchInputSchema>;


interface ItunesResult {
    trackId: number;
    collectionId: number;
    artistName: string;
    collectionName: string;
    trackName: string;
    artworkUrl100: string;
    artworkUrl600: string;
    // Fields for details page
    releaseDate: string;
    trackTimeMillis: number;
    episodeUrl: string;
    description: string;
    kind: string;
    contentAdvisoryRating?: string;
}

export async function searchPodcastShows(
  input: PodcastSearchInput
): Promise<PodcastShow[]> {
  const { query } = input;

  if (!query) {
    return [];
  }

  const url = new URL('https://itunes.apple.com/search');
  url.searchParams.append('term', query);
  url.searchParams.append('media', 'podcast');
  url.searchParams.append('entity', 'podcast');
  url.searchParams.append('limit', '25');

  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error('iTunes API response not ok:', response.statusText);
      return [];
    }
    const data = await response.json();

    const mappedResults: PodcastShow[] = data.results.map((result: ItunesResult) => ({
      collectionId: result.collectionId,
      artistName: result.artistName,
      collectionName: result.collectionName,
      artworkUrl: result.artworkUrl600 || result.artworkUrl100,
    }));
    
    return mappedResults;

  } catch (error) {
    console.error('Failed to fetch from iTunes API:', error);
    return [];
  }
}

export async function getEpisodesForShow(
  collectionId: number
): Promise<PodcastEpisode[]> {
  if (!collectionId) {
    return [];
  }

  const url = new URL('https://itunes.apple.com/lookup');
  url.searchParams.append('id', collectionId.toString());
  url.searchParams.append('entity', 'podcastEpisode');
  url.searchParams.append('limit', '100'); // Get a decent number of recent episodes

  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error('iTunes Lookup API response not ok:', response.statusText);
      return [];
    }
    const data = await response.json();
    
    // The first result is the show itself, so we slice it off.
    const episodeResults: ItunesResult[] = data.results.slice(1);

    const mappedResults: PodcastEpisode[] = episodeResults.map((result: ItunesResult) => ({
        trackId: result.trackId,
        podcastName: result.collectionName,
        episodeTitle: result.trackName,
        artworkUrl: result.artworkUrl600,
        releaseDate: result.releaseDate,
        duration: result.trackTimeMillis,
        description: result.description,
        episodeUrl: result.episodeUrl,
        contentAdvisoryRating: result.contentAdvisoryRating,
        collectionId: result.collectionId,
    }));

    return mappedResults;

  } catch (error) {
    console.error('Failed to fetch episodes from iTunes Lookup API:', error);
    return [];
  }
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
        collectionId: result.collectionId,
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
  id: number
): Promise<PodcastEpisode | null> {
  if (!id) {
    return null;
  }

  // First, do a simple lookup to get the collectionId for the given trackId.
  const initialLookupUrl = new URL('https://itunes.apple.com/lookup');
  initialLookupUrl.searchParams.append('id', id.toString());
  initialLookupUrl.searchParams.append('entity', 'podcastEpisode');
  
  let initialResponseData;
  try {
    const initialResponse = await fetch(initialLookupUrl);
    if (!initialResponse.ok) {
      console.error('Initial iTunes Lookup API response not ok:', initialResponse.statusText);
      return null;
    }
    initialResponseData = await initialResponse.json();
  } catch (error) {
    console.error('Failed to fetch initial data from iTunes Lookup API:', error);
    return null;
  }

  if (initialResponseData.resultCount === 0) {
    return null; // No results for the trackId.
  }

  const episodeInfo: ItunesResult | undefined = initialResponseData.results.find(
      (r: ItunesResult) => r.trackId === id
  );

  if (!episodeInfo || !episodeInfo.collectionId) {
      // If we can't find the specific episode or its collectionId, we can't proceed.
      return null;
  }
  
  // Now, use the collectionId to fetch all episodes, which is more reliable for getting full details.
  const collectionId = episodeInfo.collectionId;
  const fullLookupUrl = new URL('https://itunes.apple.com/lookup');
  fullLookupUrl.searchParams.append('id', collectionId.toString());
  fullLookupUrl.searchParams.append('entity', 'podcastEpisode');

  try {
    const fullResponse = await fetch(fullLookupUrl);
    if (!fullResponse.ok) {
        console.error('Full iTunes Lookup API response not ok:', fullResponse.statusText);
        return null;
    }
    const fullData = await fullResponse.json();

    const result: ItunesResult | undefined = fullData.results.find(
        (r: ItunesResult) => r.trackId === id && r.kind === 'podcast-episode'
    );

    if (!result) {
        return null;
    }

    const episodeDetails: PodcastEpisode = {
        trackId: result.trackId,
        collectionId: result.collectionId,
        podcastName: result.collectionName,
        episodeTitle: result.trackName,
        artworkUrl: result.artworkUrl600,
        releaseDate: result.releaseDate,
        duration: result.trackTimeMillis,
        episodeUrl: result.episodeUrl,
        description: result.description,
        contentAdvisoryRating: result.contentAdvisoryRating,
    };
    return episodeDetails;

  } catch (error) {
      console.error('Failed to fetch full details from iTunes Lookup API:', error);
      return null;
  }
}
