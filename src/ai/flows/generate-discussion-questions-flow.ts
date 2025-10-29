'use server';
/**
 * @fileOverview A flow for generating discussion questions for a podcast episode.
 *
 * - generateDiscussionQuestions - A function that generates discussion questions.
 * - GenerateDiscussionQuestionsInput - The input type for the function.
 * - GenerateDiscussionQuestionsOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const GenerateDiscussionQuestionsInputSchema = z.object({
  podcastName: z.string().describe('The name of the podcast.'),
  episodeTitle: z.string().describe('The title of the podcast episode.'),
  // In a real app, you might pass a full transcript or a summary.
  // For this simulation, we'll just pass the titles.
  transcript: z
    .string()
    .optional()
    .describe('A brief summary or transcript of the podcast episode.'),
});
export type GenerateDiscussionQuestionsInput = z.infer<
  typeof GenerateDiscussionQuestionsInputSchema
>;

const GenerateDiscussionQuestionsOutputSchema = z.object({
  questions: z.array(z.string()).describe('An array of discussion questions.'),
});
export type GenerateDiscussionQuestionsOutput = z.infer<
  typeof GenerateDiscussionQuestionsOutputSchema
>;

export async function generateDiscussionQuestions(
  input: GenerateDiscussionQuestionsInput
): Promise<GenerateDiscussionQuestionsOutput> {
  return discussionQuestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateDiscussionQuestionsPrompt',
  input: { schema: GenerateDiscussionQuestionsInputSchema },
  output: { schema: GenerateDiscussionQuestionsOutputSchema },
  prompt: `
    You are a podcast club facilitator. Your goal is to generate insightful, open-ended discussion questions
    for a club meeting based on a podcast episode.

    The podcast is called "{{podcastName}}" and the episode is "{{episodeTitle}}".

    {{#if transcript}}
    Here is a summary of the episode:
    {{transcript}}
    {{/if}}

    Please generate 5 thought-provoking discussion questions that will encourage a lively conversation.
    Focus on themes, surprising moments, different perspectives, and how the episode's content applies to the listeners' lives.
  `,
});

const discussionQuestionsFlow = ai.defineFlow(
  {
    name: 'discussionQuestionsFlow',
    inputSchema: GenerateDiscussionQuestionsInputSchema,
    outputSchema: GenerateDiscussionQuestionsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);


export const generateDiscussionQuestionsTool = ai.defineTool(
  {
    name: 'generateDiscussionQuestionsTool',
    description: 'Generates discussion questions for a given podcast episode.',
    inputSchema: z.object({
      podcastName: z.string().describe("The name of the podcast."),
      episodeTitle: z.string().describe("The title of the podcast episode.")
    }),
    outputSchema: GenerateDiscussionQuestionsOutputSchema,
  },
  async (input) => discussionQuestionsFlow(input)
);
