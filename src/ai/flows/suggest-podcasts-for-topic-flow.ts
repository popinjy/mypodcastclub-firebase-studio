
'use server';
/**
 * @fileOverview A flow for suggesting podcast episodes based on a topic.
 *
 * - suggestPodcastsForTopic - A function that suggests podcast episodes.
 * - SuggestPodcastsInput - The input type for the function.
 * - PodcastEpisode[] - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { PodcastEpisodeSchema } from './schemas';

const SuggestPodcastsInputSchema = z.object({
  topic: z.string().describe('The topic to find podcast episodes about.'),
});
export type SuggestPodcastsInput = z.infer<typeof SuggestPodcastsInputSchema>;

const SuggestPodcastsOutputSchema = z.array(z.object({
    podcastName: z.string().describe("The name of the podcast show (e.g., 'The Daily')."),
    episodeTitle: z.string().describe("The title of the specific podcast episode (e.g., 'A New Cold War?')."),
    artworkUrl: z.string().url().describe('A placeholder image URL from picsum.photos in the format https://picsum.photos/seed/UNIQUE_SEED/100/100.'),
}));

export type SuggestPodcastsOutput = z.infer<typeof SuggestPodcastsOutputSchema>;

export async function suggestPodcastsForTopic(
  input: SuggestPodcastsInput
): Promise<SuggestPodcastsOutput> {
  return suggestPodcastsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestPodcastsPrompt',
  input: { schema: SuggestPodcastsInputSchema },
  output: { schema: SuggestPodcastsOutputSchema },
  prompt: `
    You are an expert podcast curator for a book club-style discussion group.
    Your goal is to find 3-5 thought-provoking podcast episodes based on a given topic.

    The topic is: "{{topic}}"

    For each episode you suggest, you MUST provide the following information:
    - podcastName: The name of the podcast.
    - episodeTitle: The title of the specific episode.
    - artworkUrl: A placeholder image URL from picsum.photos. The URL should be in the format https://picsum.photos/seed/UNIQUE_SEED/100/100, where UNIQUE_SEED is a short, unique identifier for the episode (e.g., 'thedailyclimate').

    Return a JSON array of episode objects.
  `,
});

const suggestPodcastsFlow = ai.defineFlow(
  {
    name: 'suggestPodcastsFlow',
    inputSchema: SuggestPodcastsInputSchema,
    outputSchema: SuggestPodcastsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
