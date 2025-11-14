
'use server';
/**
 * @fileOverview A flow for securely creating a group conversation for a club.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeApp, getApps, App, applicationDefault } from 'firebase-admin/app';

// This is a simplified representation of the Club type for the flow input.
const ClubSchema = z.object({
  id: z.string(),
  name: z.string(),
  imageUrl: z.string(),
  members: z.record(z.string()).optional(),
});
export type CreateGroupConversationInput = z.infer<typeof ClubSchema>;

// Initialize Firebase Admin SDK
// This is necessary for server-side operations with elevated privileges.
if (!getApps().length) {
  initializeApp({
    credential: applicationDefault(),
    projectId: process.env.GCLOUD_PROJECT,
  });
}
const db = getFirestore();

export async function createGroupConversation(
  input: CreateGroupConversationInput
): Promise<{ conversationId: string | null }> {
  return createGroupConversationFlow(input);
}

const createGroupConversationFlow = ai.defineFlow(
  {
    name: 'createGroupConversationFlow',
    inputSchema: ClubSchema,
    outputSchema: z.object({ conversationId: z.string().nullable() }),
  },
  async (club) => {
    const clubRef = db.collection('clubs').doc(club.id);
    const clubDoc = await clubRef.get();

    if (!clubDoc.exists) {
        console.error(`Club with ID ${club.id} does not exist.`);
        return { conversationId: null };
    }

    const clubData = clubDoc.data() as any;

    if (clubData.groupConversationId) {
        return { conversationId: clubData.groupConversationId };
    }

    const conversationsCollection = db.collection('conversations');
    
    // Check if a conversation already exists (belt-and-suspenders)
    const q = conversationsCollection.where('clubId', '==', club.id).where('type', '==', 'group');
    const querySnapshot = await q.get();
    if (!querySnapshot.empty) {
        const existingConvoId = querySnapshot.docs[0].id;
        // Link it back if it's not already
        if (clubData.groupConversationId !== existingConvoId) {
            await clubRef.update({ groupConversationId: existingConvoId });
        }
        return { conversationId: existingConvoId };
    }
    
    // Create new conversation
    const newConversationRef = conversationsCollection.doc();
    const participantIds = Object.keys(clubData.members || {});
    
    if (participantIds.length === 0) {
        console.warn(`Attempted to create group chat for club "${club.name}" with no members.`);
        return { conversationId: null };
    }

    const newConversationData = {
        name: club.name,
        avatarUrl: club.imageUrl,
        type: 'group',
        clubId: club.id,
        participants: participantIds,
        participantProfiles: {},
        lastMessage: {
            text: 'Club chat created!',
            senderId: 'system',
            timestamp: getFirestore().FieldValue.serverTimestamp(),
        }
    };
    
    // Use a batch to create the conversation and update the club atomically
    const batch = db.batch();
    batch.set(newConversationRef, newConversationData);
    batch.update(clubRef, { groupConversationId: newConversationRef.id });

    await batch.commit();

    return { conversationId: newConversationRef.id };
  }
);
