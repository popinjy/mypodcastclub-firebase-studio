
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
import { searchPodcastEpisodes } from './search-podcasts-flow';
import { PodcastEpisodeSchema } from './schemas';

const SuggestPodcastsInputSchema = z.object({
  topic: z.string().describe('The topic to find podcast episodes about.'),
});
export type SuggestPodcastsInput = z.infer<typeof SuggestPodcastsInputSchema>;

const SuggestPodcastsOutputSchema = z.array(PodcastEpisodeSchema);

export type SuggestPodcastsOutput = z.infer<typeof SuggestPodcastsOutputSchema>;

export async function suggestPodcastsForTopic(
  input: SuggestPodcastsInput
): Promise<SuggestPodcastsOutput> {
  return suggestPodcastsFlow(input);
}

const curationPrompt = ai.definePrompt({
  name: 'curatePodcastEpisodesPrompt',
  input: {
    schema: z.object({
      topic: z.string(),
      episodes: z.array(
        z.object({
          podcastName: z.string(),
          episodeTitle: z.string(),
          description: z.string().optional(),
        })
      ),
    }),
  },
  output: { schema: SuggestPodcastsOutputSchema },
  prompt: `
    You are an expert podcast curator for a book club-style discussion group.
    Your goal is to find the 3-5 most thought-provoking podcast episodes from the provided list based on the user's topic.

    The user's topic is: "{{topic}}"

    Here is the list of episodes to choose from:
    {{#each episodes}}
    - Podcast: "{{podcastName}}", Episode: "{{episodeTitle}}"
      {{#if description}}Description: {{description}}{{/if}}
    ---
    {{/each}}

    Please select the best 3 to 5 episodes from this list that are most relevant to the topic.
    Return a JSON array of the selected episode objects. Ensure the output objects match the structure of the input episode objects.
  `,
});

const suggestPodcastsFlow = ai.defineFlow(
  {
    name: 'suggestPodcastsFlow',
    inputSchema: SuggestPodcastsInputSchema,
    outputSchema: SuggestPodcastsOutputSchema,
  },
  async (input) => {
    // 1. Search for real episodes using the iTunes API
    const searchResults = await searchPodcastEpisodes({ query: input.topic });

    if (searchResults.length === 0) {
      return [];
    }

    // 2. Prepare the data for the AI curation prompt
    const episodesForCuration = searchResults.map((ep) => ({
      trackId: ep.trackId,
      collectionId: ep.collectionId,
      podcastName: ep.podcastName,
      episodeTitle: ep.episodeTitle,
      artworkUrl: ep.artworkUrl,
      description: ep.description, // Pass the description to the AI
    }));

    // 3. Ask the AI to curate the best episodes from the search results
    const { output } = await curationPrompt({
      topic: input.topic,
      episodes: episodesForCuration,
    });
    
    if (!output) {
        return [];
    }

    // 4. Map the AI's curated choices back to the full episode data
    const curatedEpisodes = output.map(curatedEp => {
        // Find the original full episode data to ensure we have all fields (like artworkUrl, ids, etc.)
        const originalEpisode = episodesForCuration.find(
            originalEp => originalEp.episodeTitle === curatedEp.episodeTitle && originalEp.podcastName === curatedEp.podcastName
        );
        return originalEpisode || curatedEp; // Fallback to curatedEp if not found, though it should always be found.
    });

    return curatedEpisodes;
  }
);
