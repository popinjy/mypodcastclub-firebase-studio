
'use server';
/**
 * @fileOverview A flow for sending custom transactional emails using a third-party service like SendGrid.
 *
 * - sendEmail - A function that sends an email.
 * - SendEmailInput - The input type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const SendEmailInputSchema = z.object({
  to: z.string().email().describe('The email address of the recipient.'),
  from: z
    .string()
    .email()
    .describe(
      "The sender's email address. Must be a verified sender in your email provider's system (e.g., SendGrid)."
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
    console.log(
      'SIMULATION: Attempting to send custom email via third-party service:'
    );
    console.log(`To: ${input.to}`);
    console.log(`From: ${input.from}`);
    console.log(`Subject: ${input.subject}`);

    // In a real application, you would integrate with an email service here.
    // For example, using the SendGrid Node.js library:
    /*
    1. Add the SendGrid package: `npm install @sendgrid/mail`
    2. Set your API key in an environment variable (e.g., SENDGRID_API_KEY)
       
    import sgMail from '@sendgrid/mail';
    sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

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
    } catch (error) {
      console.error('SendGrid Error:', error);
      if (error.response) {
        console.error(error.response.body)
      }
      return { success: false };
    }
    */

    // Simulating a successful email send for now.
    console.log('SIMULATION: Custom email sent successfully.');
    return { success: true };
  }
);
