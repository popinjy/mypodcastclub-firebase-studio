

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

  const url = new URL('https://itunes.apple.com/lookup');
  // Use the 'id' for either a trackId or a collectionId, and get all episodes.
  url.searchParams.append('id', id.toString());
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

    // The first result is often the collection/show itself. The rest are episodes.
    // We need to find the specific episode that matches the trackId.
    const result: ItunesResult | undefined = data.results.find(
      (r: ItunesResult) => r.trackId === id && r.kind === 'podcast-episode'
    );
    
    if (!result) {
        // If not found, it might be that the provided ID was a show ID.
        // In that case, we can't determine the specific episode, so we return null.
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
    console.error('Failed to fetch from iTunes Lookup API:', error);
    return null;
  }
}
