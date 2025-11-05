'use client';

import type { PodcastSuggestion } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import Image from 'next/image';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';

interface RecentSuggestionsProps {
    suggestions: PodcastSuggestion[] | null;
    isLoading: boolean;
}

export function RecentSuggestions({ suggestions, isLoading }: RecentSuggestionsProps) {
    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Recent Suggestions</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-center items-center h-24">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!suggestions || suggestions.length === 0) {
        return null; // Don't render the component if there are no suggestions
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Recent Podcast Suggestions</CardTitle>
            </CardHeader>
            <CardContent>
                <Carousel opts={{ align: "start" }} className="w-full">
                    <CarouselContent>
                        {suggestions.map((suggestion) => {
                            const detailsUrl = `/podcasts/${suggestion.trackId}?collectionId=${suggestion.collectionId}`;
                            return (
                                <CarouselItem key={suggestion.id} className="basis-1/2 md:basis-1/3 lg:basis-1/4">
                                    <Link href={detailsUrl}>
                                        <div className="group space-y-2">
                                            <div className="overflow-hidden rounded-lg aspect-square">
                                                <Image 
                                                    src={suggestion.artworkUrl} 
                                                    alt={suggestion.episodeTitle}
                                                    width={200}
                                                    height={200}
                                                    className="object-cover w-full h-full transition-transform group-hover:scale-105"
                                                />
                                            </div>
                                            <div>
                                                <p className="font-semibold text-sm leading-tight line-clamp-2 group-hover:underline">{suggestion.episodeTitle}</p>
                                                <p className="text-xs text-muted-foreground line-clamp-1">{suggestion.podcastName}</p>
                                            </div>
                                        </div>
                                    </Link>
                                </CarouselItem>
                            );
                        })}
                    </CarouselContent>
                    <CarouselPrevious />
                    <CarouselNext />
                </Carousel>
            </CardContent>
        </Card>
    );
}
