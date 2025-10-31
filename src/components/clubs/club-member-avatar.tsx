'use client';

import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


// This is a placeholder. In a real app, you would fetch user profiles.
// For now, we'll use a placeholder to demonstrate.
const mockUserProfiles: Record<string, {name: string, photoURL: string}> = {
  "UZve50iBZAe7YuYzBuUrqJAJVII2": { name: 'Janki P.', photoURL: `https://picsum.photos/seed/UZve50iBZAe7YuYzBuUrqJAJVII2/100/100` },
  "user-2": { name: 'Ben', photoURL: 'https://picsum.photos/seed/user2/100/100' },
  "user-3": { name: 'Charlie', photoURL: 'https://picsum.photos/seed/user3/100/100' },
};


export function ClubMemberAvatar({ userId }: { userId: string }) {
    // In a real app, you would fetch the user's profile document.
    // For this example, we'll simulate it with mock data.
    const userProfile = mockUserProfiles[userId] || { name: 'Unknown', photoURL: '' };

    return (
        <Tooltip>
            <TooltipTrigger>
                <Avatar>
                    <AvatarImage src={userProfile.photoURL} alt={userProfile.name} />
                    <AvatarFallback>{userProfile.name.charAt(0)}</AvatarFallback>
                </Avatar>
            </TooltipTrigger>
            <TooltipContent>
                <p>{userProfile.name}</p>
            </TooltipContent>
        </Tooltip>
    );
}
