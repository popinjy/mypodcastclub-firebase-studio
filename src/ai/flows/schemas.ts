
import { z } from 'zod';

export const PodcastEpisodeSchema = z.object({
  podcastName: z.string().describe('The name of the podcast.'),
  episodeTitle: z.string().describe('The title of the episode.'),
  artworkUrl: z
    .string()
    .url()
    .describe('A placeholder URL for the podcast artwork.'),
});
