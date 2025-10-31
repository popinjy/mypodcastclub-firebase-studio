
'use client';

import type { PodcastSuggestion } from '@/lib/types';
import Image from 'next/image';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ThumbsUp } from 'lucide-react';
import { useFirestore, useUser, updateDocumentNonBlocking } from '@/firebase';
import { doc, increment } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface ApprovedSuggestionCardProps {
  suggestion: PodcastSuggestion;
}

export function ApprovedSuggestionCard({ suggestion }: ApprovedSuggestionCardProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const handleVote = () => {
    if (!firestore || !user) {
      toast({
        variant: 'destructive',
        title: 'Not Authenticated',
        description: 'You must be logged in to vote.',
      });
      return;
    }
    
    // Here you might want to prevent double-voting in a real app,
    // e.g., by storing user votes in a subcollection or an array on the suggestion.
    // For now, we'll just increment.

    const suggestionRef = doc(firestore, 'suggestions', suggestion.id);
    updateDocumentNonBlocking(suggestionRef, {
      votes: increment(1),
    });

    toast({
      title: 'Vote Counted!',
      description: `You upvoted "${suggestion.episodeTitle}".`,
    });
  };

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start gap-4">
          <Image
            src={suggestion.artworkUrl}
            alt={suggestion.podcastName}
            width={80}
            height={80}
            className="rounded-md bg-muted"
          />
          <div>
            <CardTitle className="text-lg leading-tight">{suggestion.episodeTitle}</CardTitle>
            <CardDescription>{suggestion.podcastName}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-grow space-y-2">
        <p className="text-sm font-semibold">Reason for suggestion:</p>
        <p className="text-sm text-muted-foreground italic">"{suggestion.reason}"</p>
      </CardContent>
      <CardFooter className="flex justify-between items-center bg-muted/50 p-4">
        <div className="flex items-center gap-2 text-primary font-bold">
          <ThumbsUp className="h-5 w-5" />
          <span>{suggestion.votes || 0} Votes</span>
        </div>
        <Button onClick={handleVote}>
          <ThumbsUp className="mr-2 h-4 w-4" />
          Upvote
        </Button>
      </CardFooter>
    </Card>
  );
}
