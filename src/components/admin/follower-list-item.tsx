'use client';

import { useDoc, useFirestore, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';
import { doc, increment, deleteField } from 'firebase/firestore';
import type { UserProfile, Club } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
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

export function FollowerListItem({ userId, club }: { userId: string, club: Club }) {
  const firestore = useFirestore();
  const { toast } = useToast();

  const userRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'users', userId);
  }, [firestore, userId]);
  
  const { data: userProfile, isLoading } = useDoc<UserProfile>(userRef);

  const handleRemoveFollower = () => {
    if (!firestore) return;

    const clubRef = doc(firestore, 'clubs', club.id);
    
    updateDocumentNonBlocking(clubRef, {
      [`followers.${userId}`]: deleteField(),
      followerCount: increment(-1)
    });

    toast({
      title: "Follower Removed",
      description: `${userProfile?.name || 'User'} is no longer following ${club.name}.`
    });
  };

  if (isLoading) {
    return <div className="h-16 w-full rounded-md bg-muted animate-pulse" />;
  }

  if (!userProfile) {
    return null;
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
           <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                <UserX className="h-4 w-4" />
                <span className="sr-only">Remove Follower</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will remove <span className="font-bold">{userProfile.name}</span> as a follower from the <span className="font-bold">{club.name}</span> club.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleRemoveFollower}>Yes, Remove Follower</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
      </div>
    </Card>
  );
}
