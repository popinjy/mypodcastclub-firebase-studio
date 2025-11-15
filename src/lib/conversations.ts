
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
} from 'firebase/firestore';
import type { Club, Conversation } from './types';
import { addDocumentNonBlocking, setDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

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
  if (club.groupConversationId) {
    return club.groupConversationId;
  }

  const conversationsRef = collection(db, 'conversations');
  const q = query(
    conversationsRef,
    where('clubId', '==', club.id),
    where('type', '==', 'group')
  );

  try {
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      // Conversation already exists, update club and return ID
      const conversationDoc = querySnapshot.docs[0];
      const clubRef = doc(db, 'clubs', club.id);
      updateDocumentNonBlocking(clubRef, { groupConversationId: conversationDoc.id });
      return conversationDoc.id;
    } else {
      // Conversation does not exist, create it
      const batch = writeBatch(db);
      
      const newConversationRef = doc(conversationsRef);
      
      const newConversation: Omit<Conversation, 'id'> = {
        clubId: club.id,
        type: 'group',
        name: club.name,
        avatarUrl: club.imageUrl,
        participants: Object.keys(club.members || {}),
        participantProfiles: {}, // Can be populated later if needed
        lastMessage: {
          text: 'Group chat created!',
          senderId: 'system',
          timestamp: serverTimestamp(),
        },
      };
      
      batch.set(newConversationRef, newConversation);
      
      // Update the club with the new conversation ID
      const clubRef = doc(db, 'clubs', club.id);
      batch.update(clubRef, { groupConversationId: newConversationRef.id });

      await batch.commit();

      return newConversationRef.id;
    }
  } catch (serverError) {
    console.error("Error in getOrCreateGroupConversation:", serverError);
    // We are removing the permission error emitter here because access is already handled
    // by the initial page load and security rules. This function should only fail
    // on a legitimate network or server error, which should be logged.
    return null;
  }
}
