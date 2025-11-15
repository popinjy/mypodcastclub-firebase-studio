
'use client';

import {
  Firestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  writeBatch,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore';
import type { Club, Conversation, UserProfile } from './types';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';

/**
 * Checks for an existing group conversation for a club. If it doesn't exist,
 * it creates one and updates the club document with the new conversation ID.
 * This is a client-side operation that relies on appropriate security rules.
 *
 * @param {Firestore} db - The Firestore instance.
 * @param {Club} club - The club object for which to find or create a conversation.
 * @returns {Promise<string | null>} The ID of the conversation, or null on error.
 */
export async function getOrCreateGroupConversation(
  db: Firestore,
  club: Club
): Promise<string | null> {
  // If the club object already has the ID, return it immediately.
  if (club.groupConversationId) {
    return club.groupConversationId;
  }

  // Check if a conversation for this club already exists in the conversations collection.
  const conversationsRef = collection(db, 'conversations');
  const q = query(
    conversationsRef,
    where('clubId', '==', club.id),
    where('type', '==', 'group')
  );

  try {
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      // Conversation already exists, update the club object and return the ID.
      const conversationDoc = querySnapshot.docs[0];
      const clubRef = doc(db, 'clubs', club.id);
      // This is a fire-and-forget update.
      updateDocumentNonBlocking(clubRef, { groupConversationId: conversationDoc.id });
      return conversationDoc.id;
    } else {
      // Conversation does not exist, so we need to create it.
      const batch = writeBatch(db);
      
      // 1. Create a new document reference for the conversation.
      const newConversationRef = doc(conversationsRef);
      
      // 2. Fetch profiles for all members of the club.
      const memberIds = Object.keys(club.members || {});
      const participantProfiles: Conversation['participantProfiles'] = {};
      
      for (const memberId of memberIds) {
        const userDocRef = doc(db, 'users', memberId);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data() as UserProfile;
          participantProfiles[memberId] = {
            name: userData.name || userData.email || 'User',
            avatarUrl: userData.avatarUrl || '',
          };
        }
      }

      // 3. Define the new conversation object.
      const newConversation: Omit<Conversation, 'id'> = {
        clubId: club.id,
        type: 'group',
        name: club.name,
        avatarUrl: club.imageUrl,
        participantIds: memberIds,
        participantProfiles, // Include the fetched profiles
        lastMessage: {
          text: 'Group chat created!',
          senderId: 'system',
          timestamp: serverTimestamp(),
        },
      };
      
      // 4. Add the set operation for the new conversation to the batch.
      batch.set(newConversationRef, newConversation);
      
      // 5. Add the update operation for the club to the batch.
      const clubRef = doc(db, 'clubs', club.id);
      batch.update(clubRef, { groupConversationId: newConversationRef.id });

      // 6. Commit the batch.
      await batch.commit();

      // Return the ID of the newly created conversation.
      return newConversationRef.id;
    }
  } catch (serverError) {
    console.error("Error in getOrCreateGroupConversation:", serverError);
    return null;
  }
}
