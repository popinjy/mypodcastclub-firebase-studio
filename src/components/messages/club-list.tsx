'use client';

import { useMemo } from 'react';
import type { Club } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import Link from 'next/link';

interface ClubListProps {
  clubs: Club[];
  isLoading: boolean;
  selectedClubId: string | null;
  onSelectClub: (club: Club) => void;
}

export function ClubList({ clubs, isLoading, selectedClubId, onSelectClub }: ClubListProps) {
  
  return (
    <div className="h-full flex flex-col border-r">
      <CardHeader>
        <CardTitle className="font-headline text-xl">Your Clubs</CardTitle>
      </CardHeader>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {isLoading && <p className="p-4 text-muted-foreground">Loading clubs...</p>}
          {!isLoading && clubs && clubs.length > 0 ? (
            clubs.map(club => {
              const isSelected = selectedClubId === club.id;
              return (
                <div
                  key={club.id}
                  onClick={() => onSelectClub(club)}
                  className={cn(
                    "flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-muted",
                    isSelected && "bg-muted"
                  )}
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={club.imageUrl} />
                    <AvatarFallback>{club.name?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 truncate">
                    <p className="font-semibold truncate text-sm">{club.name}</p>
                    {club.groupConversationId ? (
                        <p className="text-xs text-muted-foreground truncate" title={club.groupConversationId}>
                            ID: {club.groupConversationId}
                        </p>
                    ) : (
                        <p className="text-xs text-muted-foreground truncate">
                            Click to start chat
                        </p>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            !isLoading && (
              <div className="text-center text-muted-foreground p-8">
                <p className="mb-4">You haven't joined any clubs yet. Join a club to start messaging!</p>
                <Button asChild>
                  <Link href="/clubs/find">Find a Club</Link>
                </Button>
              </div>
            )
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
