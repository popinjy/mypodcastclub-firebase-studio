
'use server';
/**
 * @fileOverview A flow for searching podcast episodes.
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
    podcastName: z.string().describe('The name of the podcast.'),
    episodeTitle: z.string().describe('The title of the episode.'),
    artworkUrl: z.string().url().describe('The URL for the podcast artwork.'),
});
export type PodcastEpisode = z.infer<typeof PodcastEpisodeSchema>;

const PodcastSearchOutputSchema = z.array(PodcastEpisodeSchema);

export async function searchPodcastEpisodes(input: PodcastSearchInput): Promise<PodcastEpisode[]> {
  // In a real app, you would call an external API here.
  // For now, we'll return mock data.
  return searchPodcastsFlow(input);
}

// This tool is a placeholder. In a real application, you would implement
// a tool that calls the Apple Podcasts API or another podcast directory.
export const searchPodcastsTool = ai.defineTool(
  {
    name: 'searchPodcastsTool',
    description: 'Searches for podcast episodes based on a query.',
    inputSchema: PodcastSearchInputSchema,
    outputSchema: PodcastSearchOutputSchema,
  },
  async (input) => {
    console.log(`(Simulated) Searching for podcasts with query: ${input.query}`);
    // Returning mock data for demonstration purposes.
    return [
        {
            podcastName: "The Daily",
            episodeTitle: "The State of the Presidential Race",
            artworkUrl: "https://picsum.photos/seed/thedaily/100/100"
        },
        {
            podcastName: "SmartLess",
            episodeTitle: "Will Ferrell",
            artworkUrl: "https://picsum.photos/seed/smartless/100/100"
        },
        {
            podcastName: "Crime Junkie",
            episodeTitle: "MURDERED: Ashley Nees",
            artworkUrl: "https://picsum.photos/seed/crimejunkie/100/100"
        },
        {
            podcastName: "Waveform",
            episodeTitle: "The M4 iPad Pro Review!",
            artworkUrl: "https://picsum.photos/seed/waveform/100/100"
        },
        {
            podcastName: "Huberman Lab",
            episodeTitle: "Dr. Paul Conti: How to Build & Maintain Healthy Relationships",
            artworkUrl: "https://picsum.photos/seed/huberman/100/100"
        }
    ].filter(p => p.podcastName.toLowerCase().includes(input.query.toLowerCase()) || p.episodeTitle.toLowerCase().includes(input.query.toLowerCase()));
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
