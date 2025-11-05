'use client';

import type { FeedSuggestion } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '../ui/badge';
import { Lightbulb } from 'lucide-react';

export function SuggestionCard({ suggestion }: { suggestion: FeedSuggestion }) {
    const detailsUrl = `/podcasts/${suggestion.trackId}?collectionId=${suggestion.collectionId}`;

    return (
        <Card>
            <CardHeader className="pb-3">
                 <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border">
                        <AvatarImage src={suggestion.suggestedBy.avatarUrl} />
                        <AvatarFallback>{suggestion.suggestedBy.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                         <div className="flex items-baseline gap-2">
                            <span className="font-semibold text-sm">{suggestion.suggestedBy.name}</span>
                            <span className="text-xs text-muted-foreground">
                                {suggestion.timestamp ? formatDistanceToNow(suggestion.timestamp.toDate(), { addSuffix: true }) : 'Just now'}
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            suggested a podcast for <span className="font-medium text-foreground">{suggestion.clubName}</span>
                        </p>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Link href={detailsUrl} className="block group">
                    <div className="flex items-start gap-4 p-4 rounded-md border bg-muted/50 hover:bg-muted transition-colors">
                        <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={80} height={80} className="rounded-md shadow-lg" />
                        <div className="flex-1 space-y-1 text-left">
                            <p className="font-semibold text-base leading-tight group-hover:underline">{suggestion.episodeTitle}</p>
                            <p className="text-sm text-muted-foreground">{suggestion.podcastName}</p>
                             <blockquote className="text-sm text-muted-foreground border-l-2 pl-3 italic pt-2">
                                "{suggestion.reason}"
                            </blockquote>
                        </div>
                    </div>
                </Link>
            </CardContent>
             <CardFooter className="pt-0 pb-3 px-4">
                <Badge variant="secondary" className="ml-auto">
                    <Lightbulb className="mr-2 h-4 w-4" />
                    New Suggestion
                </Badge>
            </CardFooter>
        </Card>
    );
}
