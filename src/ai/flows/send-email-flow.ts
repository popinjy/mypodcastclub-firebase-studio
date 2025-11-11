'use server';
/**
 * @fileOverview A flow for sending emails, designed to be used with a service like SendGrid.
 *
 * - sendEmail - A function that sends an email.
 * - SendEmailInput - The input type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const SendEmailInputSchema = z.object({
  to: z.string().email().describe('The email address of the recipient.'),
  from: z.string().email().describe("The sender's email address."),
  subject: z.string().describe('The subject line of the email.'),
  body: z.string().describe('The HTML body content of the email.'),
});
export type SendEmailInput = z.infer<typeof SendEmailInputSchema>;

export async function sendEmail(input: SendEmailInput): Promise<{ success: boolean }> {
  return sendEmailFlow(input);
}

const sendEmailFlow = ai.defineFlow(
  {
    name: 'sendEmailFlow',
    inputSchema: SendEmailInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async (input) => {
    console.log('Attempting to send email with the following details:');
    console.log(`To: ${input.to}`);
    console.log(`From: ${input.from}`);
    console.log(`Subject: ${input.subject}`);

    // In a real application, you would integrate with an email service here.
    // For example, using the SendGrid Node.js library:
    /*
    1. Add the SendGrid package: `npm install @sendgrid/mail`
    2. Make sure your API key is in an environment variable (e.g., SENDGRID_API_KEY)
       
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
      // For more details on error handling, see:
      // https://github.com/sendgrid/sendgrid-nodejs/blob/main/docs/use-cases/error-handling.md
      if (error.response) {
        console.error(error.response.body)
      }
      return { success: false };
    }
    */

    // Simulating a successful email send for now.
    console.log('SIMULATION: Email sent successfully.');
    return { success: true };
  }
);
