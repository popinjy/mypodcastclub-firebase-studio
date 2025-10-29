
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

const PodcastSearchInputSchema = z.object({
  query: z.string().describe('The search query for podcast episodes.'),
});
export type PodcastSearchInput = z.infer<typeof PodcastSearchInputSchema>;

export type PodcastEpisode = z.infer<typeof PodcastEpisodeSchema>;

const PodcastSearchOutputSchema = z.array(PodcastEpisodeSchema);
export type PodcastSearchOutput = z.infer<typeof PodcastSearchOutputSchema>;

// Mock data for podcast episodes
const mockEpisodes: PodcastEpisode[] = [
    { podcastName: 'The Daily', episodeTitle: 'A Weekend in the Country', artworkUrl: 'https://picsum.photos/seed/thedaily1/100/100' },
    { podcastName: 'The Daily', episodeTitle: 'The Sunday Read: \'The School Where the Pandemic Never Ended\'', artworkUrl: 'https://picsum.photos/seed/thedaily2/100/100' },
    { podcastName: 'HBR IdeaCast', episodeTitle: 'How to Work with a Narcissist', artworkUrl: 'https://picsum.photos/seed/hbr1/100/100' },
    { podcastName: 'HBR IdeaCast', episodeTitle: 'Stop Multitasking and Try Timeboxing', artworkUrl: 'https://picsum.photos/seed/hbr2/100/100' },
    { podcastName: 'Waveform', episodeTitle: 'The Humane AI Pin is Here!', artworkUrl: 'https://picsum.photos/seed/waveform/100/100' },
    { podcastName: 'Crime Junkie', episodeTitle: 'MURDERED: Laci Peterson', artworkUrl: 'https://picsum.photos/seed/crimejunkie/100/100' },
    { podcastName: 'SmartLess', episodeTitle: 'Will Ferrell', artworkUrl: 'https://picsum.photos/seed/smartless/100/100' },
    { podcastName: 'Huberman Lab', episodeTitle: 'The Science of Setting & Achieving Goals', artworkUrl: 'https://picsum.photos/seed/huberman/100/100' },
    { podcastName: 'Acrquired', episodeTitle: 'The Apple Vision Pro', artworkUrl: 'https://picsum.photos/seed/acquired/100/100' },
    { podcastName: 'Stuff You Should Know', episodeTitle: 'How the Post Office Works', artworkUrl: 'https://picsum.photos/seed/sysk/100/100' },
];

export async function searchPodcastEpisodes(
  input: PodcastSearchInput
): Promise<PodcastSearchOutput> {
  const { query } = input;
  const lowercasedQuery = query.toLowerCase();

  const filteredEpisodes = mockEpisodes.filter(episode =>
    episode.podcastName.toLowerCase().includes(lowercasedQuery) ||
    episode.episodeTitle.toLowerCase().includes(lowercasedQuery)
  );

  return Promise.resolve(filteredEpisodes.slice(0, 5));
}
