'use client';

import { useState } from 'react';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { mockPodcastSuggestions as initialSuggestions } from '@/lib/mock-data';
import type { PodcastSuggestion } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Check, X, ArrowLeft, ThumbsUp, ThumbsDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

export default function SuggestionsPage() {
  const [suggestions, setSuggestions] = useState<PodcastSuggestion[]>(initialSuggestions);
  const { toast } = useToast();

  const handleSuggestion = (suggestionId: string, accepted: boolean) => {
    const suggestion = suggestions.find(s => s.id === suggestionId);
    if (!suggestion) return;

    setSuggestions(
      suggestions.map(s =>
        s.id === suggestionId ? { ...s, status: accepted ? 'approved' : 'rejected' } : s
      )
    );

    toast({
        title: accepted ? "Suggestion Approved" : "Suggestion Rejected",
        description: `"${suggestion.episodeTitle}" has been ${accepted ? 'approved' : 'rejected'}.`
    });
  };

  const pendingSuggestions = suggestions.filter(s => s.status === 'pending');
  const reviewedSuggestions = suggestions.filter(s => s.status !== 'pending');

  return (
    <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 space-y-8">
            <div className="flex items-center gap-4">
              <Button asChild variant="outline" size="icon" className="h-8 w-8">
                  <Link href="/admin">
                      <ArrowLeft className="h-4 w-4" />
                      <span className="sr-only">Back to Admin</span>
                  </Link>
              </Button>
              <h1 className="text-3xl font-headline font-bold text-foreground">
                Podcast Suggestions
              </h1>
            </div>

            <section>
                <h2 className="text-2xl font-semibold font-headline mb-4">Pending Review ({pendingSuggestions.length})</h2>
                {pendingSuggestions.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {pendingSuggestions.map(suggestion => (
                            <Card key={suggestion.id} className="flex flex-col">
                                <CardHeader>
                                    <div className="flex items-start gap-4">
                                        <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={80} height={80} className="rounded-md bg-muted" />
                                        <div>
                                            <CardTitle className="text-lg leading-tight">{suggestion.episodeTitle}</CardTitle>
                                            <CardDescription>{suggestion.podcastName}</CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-grow space-y-4">
                                    <div className="space-y-1">
                                        <p className="text-sm font-semibold">Reason:</p>
                                        <p className="text-sm text-muted-foreground italic">"{suggestion.reason}"</p>
                                    </div>
                                    <div className="flex items-center gap-2 pt-2 border-t">
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={suggestion.suggestedBy.avatarUrl} alt={suggestion.suggestedBy.name} />
                                            <AvatarFallback>{suggestion.suggestedBy.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <p className="text-sm text-muted-foreground">Suggested by <span className="font-semibold text-foreground">{suggestion.suggestedBy.name}</span></p>
                                    </div>
                                </CardContent>
                                <CardFooter className="flex gap-2">
                                    <Button className="w-full" variant="outline" onClick={() => handleSuggestion(suggestion.id, false)}>
                                        <ThumbsDown className="mr-2 h-4 w-4" /> Reject
                                    </Button>
                                    <Button className="w-full" onClick={() => handleSuggestion(suggestion.id, true)}>
                                        <ThumbsUp className="mr-2 h-4 w-4" /> Approve
                                    </Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground">No pending suggestions to review.</p>
                    </div>
                )}
            </section>

             <section>
                <h2 className="text-2xl font-semibold font-headline mb-4">Reviewed Suggestions ({reviewedSuggestions.length})</h2>
                <div className="space-y-2">
                    {reviewedSuggestions.map(suggestion => (
                        <Card key={suggestion.id} className="flex items-center justify-between p-4">
                             <div className="flex items-center gap-4">
                                <Image src={suggestion.artworkUrl} alt={suggestion.podcastName} width={40} height={40} className="rounded-md bg-muted" />
                                <div>
                                    <p className="font-semibold text-sm">{suggestion.episodeTitle}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {suggestion.podcastName} &middot; Suggested by {suggestion.suggestedBy.name}
                                    </p>
                                </div>
                            </div>
                            <Badge variant={suggestion.status === 'approved' ? 'secondary' : 'destructive'}>
                                {suggestion.status}
                            </Badge>
                        </Card>
                    ))}
                </div>
            </section>

          </main>
        </SidebarInset>
    </SidebarProvider>
  );
}
