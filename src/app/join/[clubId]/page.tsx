'use client';

import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import placeholderImagesData from '@/lib/placeholder-images.json';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, Leaf } from 'lucide-react';
import { useClubs } from '@/context/clubs-context';
import { useEffect, useState } from 'react';
import { Club } from '@/lib/types';

export default function JoinClubPage({ params }: { params: { clubId: string } }) {
  const { getClubById } = useClubs();
  const [club, setClub] = useState<Club | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const foundClub = getClubById(params.clubId);
    setClub(foundClub);
    setLoading(false);
  }, [getClubById, params.clubId]);

  const joinBanner = placeholderImagesData.placeholderImages.find(img => img.id === 'join-club-banner');

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!club) {
    notFound();
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-8">
        <div className="absolute top-8 left-8 flex items-center gap-2 z-10">
            <div className="bg-primary rounded-lg p-2 text-primary-foreground">
                <Leaf className="w-5 h-5" />
            </div>
            <span className="text-lg font-headline font-semibold">Clink Collective</span>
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
                 <div className="relative h-24 w-24 rounded-full overflow-hidden border-4 border-background mb-4">
                    <Image
                        src={club.imageUrl}
                        alt={club.name}
                        fill
                        className="object-cover"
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
                    <Link href="/">
                        Join Club and View Dashboard
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                </Button>
            </CardContent>
        </Card>
        
        <div className="absolute bottom-8 text-center z-10 text-sm text-foreground/60">
            <p>Already a member? <Link href="/" className="underline hover:text-primary">Sign in</Link></p>
        </div>
    </div>
  );
}
