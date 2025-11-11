
'use server';
/**
 * @fileOverview A flow for sending custom transactional emails using SendGrid.
 *
 * - sendEmail - A function that sends an email.
 * - SendEmailInput - The input type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import sgMail from '@sendgrid/mail';

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

export const SendEmailInputSchema = z.object({
  to: z.string().email().describe('The email address of the recipient.'),
  from: z
    .string()
    .email()
    .describe(
      "The sender's email address. Must be a verified sender in your SendGrid account."
    ),
  subject: z.string().describe('The subject line of the email.'),
  body: z.string().describe('The HTML body content of the email.'),
});
export type SendEmailInput = z.infer<typeof SendEmailInputSchema>;

export async function sendEmail(
  input: SendEmailInput
): Promise<{ success: boolean }> {
  return sendEmailFlow(input);
}

const sendEmailFlow = ai.defineFlow(
  {
    name: 'sendEmailFlow',
    inputSchema: SendEmailInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async (input) => {
    // This flow is for sending custom application emails (e.g., notifications, greetings).
    // It is NOT for password resets or email verification, which are handled by Firebase Authentication directly.
    if (!process.env.SENDGRID_API_KEY) {
        console.error("SENDGRID_API_KEY is not set. Email will not be sent.");
        return { success: false };
    }

    const msg = {
      to: input.to,
      from: input.from, // This must be a verified sender in your SendGrid account
      subject: input.subject,
      html: input.body,
    };

    try {
      await sgMail.send(msg);
      console.log('Email sent successfully via SendGrid.');
      return { success: true };
    } catch (error: any) {
      console.error('SendGrid Error:', error);
      if (error.response) {
        console.error(error.response.body)
      }
      return { success: false };
    }
  }
);
