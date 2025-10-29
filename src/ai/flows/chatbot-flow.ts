'use server';
/**
 * @fileOverview A chatbot flow that can search for podcasts and generate discussion questions.
 *
 * - chat - A function that handles the chatbot conversation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { generateDiscussionQuestionsTool } from './generate-discussion-questions-flow';
import { searchPodcastsTool } from './search-podcasts-flow';

const ChatInputSchema = z.object({
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
  })),
  prompt: z.string(),
});

const ChatOutputSchema = z.string();

export async function chat(
  input: z.infer<typeof ChatInputSchema>
): Promise<z.infer<typeof ChatOutputSchema>> {
  return chatbotFlow(input);
}

const chatbotFlow = ai.defineFlow(
  {
    name: 'chatbotFlow',
    inputSchema: ChatInputSchema,
    outputSchema: ChatOutputSchema,
  },
  async (input) => {
    const { output } = await ai.generate({
      model: 'googleai/gemini-2.5-flash',
      prompt: input.prompt,
      history: input.history,
      tools: [generateDiscussionQuestionsTool, searchPodcastsTool],
      system: `You are a helpful assistant for a podcast club.
      You can help users find podcasts to discuss, or generate discussion questions for a podcast they have already chosen.
      When you find podcasts, present them in a friendly, readable format.
      When you generate discussion questions, present them as a list.
      `,
    });
    return output?.text ?? 'Sorry, I could not process that. Please try again.';
  }
);
