
'use client';

import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function ClubMemberAvatar({ userId }: { userId: string }) {
  const firestore = useFirestore();

  // NOTE: This component assumes a /users/{userId} collection exists
  // with documents that contain displayName and photoURL fields.
  // In a real app, this would fetch actual user data.
  // For this mock, we'll simulate it.
  
  const userRef = useMemoFirebase(() => {
      if (!firestore) return null;
      // This is a placeholder. In a real app you might not have a public /users collection
      // and would need a different way to get member info if rules are locked down.
      // For now, we simulate fetching from a hypothetical public profile collection.
      return doc(firestore, 'users', userId);
  }, [firestore, userId]);
  
  // This hook will likely fail if you don't have a `users` collection readable by everyone.
  // We'll mock the data for the UI demonstration.
  // const { data: userProfile } = useDoc<UserProfile>(userRef);
  
  const mockProfiles: Record<string, {name: string, avatar: string}> = {
      'user-1': { name: 'Alex', avatar: 'https://picsum.photos/seed/user1/100/100'},
      'user-2': { name: 'Ben', avatar: 'https://picsum.photos/seed/user2/100/100'},
      'user-3': { name: 'Charlie', avatar: 'https://picsum.photos/seed/user3/100/100'},
      'user-4': { name: 'Diana', avatar: 'https://picsum.photos/seed/user4/100/100'},
  }

  const userProfile = mockProfiles[userId] || { name: 'User', avatar: `https://picsum.photos/seed/${userId}/100/100`};
  const displayName = userProfile?.name || 'Loading...';
  const photoURL = userProfile?.avatar;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
            <Avatar className="h-10 w-10 border-2 border-background">
                <AvatarImage src={photoURL} alt={displayName} />
                <AvatarFallback>{displayName.charAt(0)}</AvatarFallback>
            </Avatar>
        </TooltipTrigger>
        <TooltipContent>
          <p>{displayName}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
