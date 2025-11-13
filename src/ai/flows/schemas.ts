
import { z } from 'zod';

export const PodcastEpisodeSchema = z.object({
  podcastName: z.string().describe('The name of the podcast.'),
  episodeTitle: z.string().describe('The title of the episode.'),
  artworkUrl: z
    .string()
    .url()
    .describe('A placeholder URL for the podcast artwork.'),
});

export const SendEmailInputSchema = z.object({
  to: z.string().email().describe('The email address of the recipient.'),
  from: z
    .string()
    .email()
    .describe(
      "The sender's email address. Must be a verified sender in your SendGrid account."
    ),
  subject: z.string().optional().describe('The subject line of the email.'),
  body: z.string().optional().describe('The HTML body content of the email.'),
  templateId: z.string().optional().describe('The ID of the SendGrid dynamic template.'),
  dynamicTemplateData: z.record(z.any()).optional().describe('Data for the dynamic template.')
});
export type SendEmailInput = z.infer<typeof SendEmailInputSchema>;
