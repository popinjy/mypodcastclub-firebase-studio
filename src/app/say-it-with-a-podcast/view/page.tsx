
'use client';

import { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lightbulb, Music, Podcast, ArrowRight, CornerUpLeft } from 'lucide-react';
import { AppFooter } from '@/components/layout/app-footer';

function GreetingCardContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    const recipient = searchParams.get('recipient');
    const sender = searchParams.get('sender');
    const message = searchParams.get('message');
    const episodeTitle = searchParams.get('episodeTitle');
    const podcastName = searchParams.get('podcastName');
    const artworkUrl = searchParams.get('artworkUrl');
    const trackId = searchParams.get('trackId');
    const collectionId = searchParams.get('collectionId');

    if (!recipient || !sender || !message || !episodeTitle || !podcastName || !artworkUrl || !trackId) {
        return (
            <div className="text-center">
                <CardTitle>Oops!</CardTitle>
                <CardDescription>It looks like this greeting link is incomplete or invalid.</CardDescription>
                <Button onClick={() => router.push('/')} className="mt-4">Go Home</Button>
            </div>
        )
    }

    const podcastDetailsUrl = `/podcasts/${trackId}?collectionId=${collectionId}`;

    return (
        <Card className="z-10 w-full max-w-lg animate-fade-in-up shadow-2xl overflow-hidden">
            <CardHeader className="bg-muted/50 p-6 text-center">
                <p className="text-muted-foreground">A podcast greeting for</p>
                <h1 className="font-headline text-4xl font-bold text-primary">{recipient}</h1>
            </CardHeader>
            <CardContent className="p-6 text-center space-y-6">
                <blockquote className="text-xl italic text-foreground/80 border-none p-0">
                    "{message}"
                </blockquote>
                <p className="text-muted-foreground">- {sender}</p>

                <div className="space-y-2 pt-6 border-t">
                    <p className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">Straight from My Queue to You</p>
                    <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-md border text-left">
                        <Image
                            src={artworkUrl}
                            alt={podcastName}
                            width={100}
                            height={100}
                            className="rounded-lg shadow-md flex-shrink-0"
                        />
                        <div className="flex-1">
                            <h3 className="font-bold text-lg">{episodeTitle}</h3>
                            <p className="text-muted-foreground">{podcastName}</p>
                            <Button asChild size="sm" className="mt-3">
                                <Link href={podcastDetailsUrl}>
                                    <Podcast className="mr-2 h-4 w-4" />
                                    View Episode Details
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="bg-muted/50 p-4">
                 <Button asChild variant="outline" className="w-full">
                    <Link href="/say-it-with-a-podcast">
                        <CornerUpLeft className="mr-2 h-4 w-4" />
                        Create Your Own Greeting
                    </Link>
                </Button>
            </CardFooter>
        </Card>
    );
}

export default function GreetingCardPage() {
  return (
    <div className="relative flex min-h-screen flex-col">
        <div className="absolute top-8 left-8 flex items-center gap-2 z-10">
            <div className="bg-primary rounded-lg p-2 text-primary-foreground">
                <Lightbulb className="w-5 h-5" />
            </div>
            <Link href="/" className="text-lg font-headline font-semibold">My Podcast Club</Link>
        </div>

        <div className="flex-grow flex items-center justify-center p-4 sm:p-8">
            <Suspense fallback={<div>Loading greeting...</div>}>
                <GreetingCardContent />
            </Suspense>
        </div>
        
        <AppFooter />
    </div>
  );
}

    