
'use client';

import { useParams, notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { Club } from '@/lib/types';
import { doc } from 'firebase/firestore';
import placeholderImagesData from '@/lib/placeholder-images.json';
import { Loader2 } from 'lucide-react';

export default function JoinClubPage() {
  const params = useParams();
  const clubId = params.clubId as string;
  const firestore = useFirestore();

  const clubRef = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return doc(firestore, 'clubs', clubId);
  }, [firestore, clubId]);
  
  const { data: club, isLoading, error } = useDoc<Club>(clubRef);

  const joinBanner = placeholderImagesData.placeholderImages.find(img => img.id === 'join-club-banner');

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <span className="ml-4">Loading Club...</span>
      </div>
    );
  }

  // This condition now correctly handles the 404 case.
  // notFound() is only called if loading is complete AND there was an error OR the club doc doesn't exist.
  if (!isLoading && (error || !club)) {
    return notFound();
  }

  // Because of the check above, if we reach here, club is guaranteed to be non-null.
  if (!club) {
      return null;
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-8">
        <div className="absolute top-8 left-8 flex items-center gap-2 z-10">
            <div className="bg-primary rounded-lg p-2 text-primary-foreground">
                <Lightbulb className="w-5 h-5" />
            </div>
            <span className="text-lg font-headline font-semibold">My Podcast Club</span>
        </div>

        {joinBanner && (
             <Image
                src={joinBanner.imageUrl}
                alt={joinBanner.description}
                fill
                className="object-cover z-0"
                data-ai-hint={joinBanner.imageHint}
            />
        )}
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />

        <Card className="z-10 w-full max-w-md animate-fade-in-up shadow-2xl">
            <CardHeader className="items-center text-center">
                 <div className="relative h-24 w-24 rounded-full overflow-hidden border-4 border-background mb-4 bg-muted/20">
                    <Image
                        src={club.imageUrl}
                        alt={club.name}
                        fill
                        className="object-contain"
                        data-ai-hint={club.imageHint}
                    />
                </div>
                <CardDescription>You've been invited to join</CardDescription>
                <CardTitle className="font-headline text-3xl">{club.name}</CardTitle>
            </CardHeader>
            <CardContent className="text-center">
                <p className="text-muted-foreground mb-6">
                    "{club.description}"
                </p>
                <Button asChild size="lg" className="w-full">
                    <Link href={`/signup?redirect=/clubs/${clubId}`}>
                        Sign Up to Join Club
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                </Button>
            </CardContent>
        </Card>
        
        <div className="absolute bottom-8 text-center z-10 text-sm text-foreground/60">
            <p>Already a member? <Link href={`/login?redirect=/my-clubs/${clubId}`} className="underline hover:text-primary">Sign in</Link></p>
        </div>
    </div>
  );
}
