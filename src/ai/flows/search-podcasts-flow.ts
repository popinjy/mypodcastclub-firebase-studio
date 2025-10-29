
'use server';
/**
 * @fileOverview A flow for searching podcast episodes using the iTunes API.
 *
 * - searchPodcastEpisodes - A function that searches for podcast episodes.
 * - PodcastSearchInput - The input type for the search function.
 * - PodcastEpisode - The type for a single podcast episode result.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const PodcastSearchInputSchema = z.object({
  query: z.string().describe('The search query for podcast episodes.'),
});
export type PodcastSearchInput = z.infer<typeof PodcastSearchInputSchema>;

export const PodcastEpisodeSchema = z.object({
    trackId: z.number().describe('The unique ID for the episode track.'),
    podcastName: z.string().describe('The name of the podcast.'),
    episodeTitle: z.string().describe('The title of the episode.'),
    artworkUrl: z.string().url().describe('The URL for the podcast artwork.'),
});
export type PodcastEpisode = z.infer<typeof PodcastEpisodeSchema>;

const PodcastSearchOutputSchema = z.array(PodcastEpisodeSchema);

export async function searchPodcastEpisodes(input: PodcastSearchInput): Promise<PodcastEpisode[]> {
  const searchPodcastsTool = ai.defineTool(
    {
      name: 'searchPodcastsTool',
      description: 'Searches for podcast episodes based on a query using the iTunes API.',
      inputSchema: PodcastSearchInputSchema,
      outputSchema: PodcastSearchOutputSchema,
    },
    async (input) => {
        try {
            const url = new URL('https://itunes.apple.com/search');
            url.searchParams.append('term', input.query);
            url.searchParams.append('entity', 'podcastEpisode');
            url.searchParams.append('limit', '20');

            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`iTunes API request failed with status ${response.status}`);
            }
            const data = await response.json();
            
            return data.results.map((item: any) => ({
                trackId: item.trackId,
                podcastName: item.collectionName,
                episodeTitle: item.trackName,
                artworkUrl: item.artworkUrl100 || item.artworkUrl60 || item.artworkUrl600,
            })).filter((item: PodcastEpisode) => item.artworkUrl && item.trackId); // Ensure we have an image and id
      } catch (error) {
          console.error("Error searching podcasts:", error);
          // Return an empty array or throw an error, depending on desired error handling
          return [];
      }
    }
  );


  const searchPodcastsFlow = ai.defineFlow(
    {
      name: 'searchPodcastsFlow',
      inputSchema: PodcastSearchInputSchema,
      outputSchema: PodcastSearchOutputSchema,
    },
    async (input) => {
      const results = await searchPodcastsTool(input);
      return results;
    }
  );

  return searchPodcastsFlow(input);
}
