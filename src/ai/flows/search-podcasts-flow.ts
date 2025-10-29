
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
    artworkUrl: z.string().url().describe('A placeholder URL for the podcast artwork.'),
});
export type PodcastEpisode = z.infer<typeof PodcastEpisodeSchema>;

const PodcastSearchOutputSchema = z.array(PodcastEpisodeSchema);
export type PodcastSearchOutput = z.infer<typeof PodcastSearchOutputSchema>;

export async function searchPodcastEpisodes(
  input: PodcastSearchInput
): Promise<PodcastSearchOutput> {
  return searchPodcastsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'searchPodcastsPrompt',
  input: { schema: PodcastSearchInputSchema },
  output: { schema: PodcastSearchOutputSchema },
  prompt: `
    You are an expert podcast search engine.
    Your goal is to find 5 relevant podcast episodes based on a user's search query.

    The query is: "{{query}}"

    For each episode you find, you MUST provide the following information:
    - podcastName: The name of the podcast.
    - episodeTitle: The title of the specific episode.
    - artworkUrl: A placeholder image URL from picsum.photos. The URL should be in the format https://picsum.photos/seed/UNIQUE_SEED/100/100, where UNIQUE_SEED is a short, unique identifier for the episode (e.g., 'thedailyclimate').

    Return a JSON array of 5 episode objects.
  `,
});

const searchPodcastsFlow = ai.defineFlow(
  {
    name: 'searchPodcastsFlow',
    inputSchema: PodcastSearchInputSchema,
    outputSchema: PodcastSearchOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
