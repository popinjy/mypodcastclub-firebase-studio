
'use client';

import { useMemo } from 'react';
import { useDoc, useFirestore, useMemoFirebase, useUser, updateDocumentNonBlocking } from '@/firebase';
import { doc, increment, deleteField } from 'firebase/firestore';
import type { UserProfile, Club } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UserX } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';

export function MemberListItem({ userId, club }: { userId: string, club: Club }) {
  const { user: currentUser } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'users', userId);
  }, [firestore, userId]);
  
  const { data: userProfile, isLoading } = useDoc<UserProfile>(userRef);

  const isOwner = club.ownerId === userId;
  const isSelf = currentUser?.uid === userId;

  const handleRemoveMember = () => {
    if (!firestore || isOwner || isSelf) return;

    const clubRef = doc(firestore, 'clubs', club.id);
    
    updateDocumentNonBlocking(clubRef, {
      [`members.${userId}`]: deleteField(),
      memberCount: increment(-1)
    });

    toast({
      title: "Member Removed",
      description: `${userProfile?.name || 'User'} has been removed from ${club.name}.`
    });
  };

  if (isLoading) {
    return <div className="h-16 w-full rounded-md bg-muted animate-pulse" />;
  }

  if (!userProfile) {
    return null; // Or some fallback UI for a user that couldn't be fetched
  }

  return (
    <Card className="p-3 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Avatar className="h-10 w-10">
          <AvatarImage src={userProfile.avatarUrl} />
          <AvatarFallback>{userProfile.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-semibold">{userProfile.name}</p>
          <p className="text-sm text-muted-foreground">{userProfile.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {isOwner && <Badge variant="secondary">Owner</Badge>}
        {!isOwner && !isSelf && (
           <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                <UserX className="h-4 w-4" />
                <span className="sr-only">Remove Member</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently remove <span className="font-bold">{userProfile.name}</span> from the <span className="font-bold">{club.name}</span> club. They will lose access to all club content.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleRemoveMember}>Yes, Remove Member</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </Card>
  );
}

