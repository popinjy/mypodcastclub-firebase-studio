'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { searchPodcastEpisodes, PodcastEpisode } from '@/ai/flows/search-podcasts-flow';
import { generateDiscussionQuestions } from '@/ai/flows/generate-discussion-questions-flow';
import Image from 'next/image';
import { Loader2, Search, Wand2, Sparkles, MessageCircleQuestion } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

export default function AiSandboxPage() {
    const { toast } = useToast();
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
    const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
    const [discussionQuestions, setDiscussionQuestions] = useState<string[]>([]);

    const [isSearching, setIsSearching] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

    const handleSearch = async () => {
        if (!searchQuery) return;
        setIsSearching(true);
        setDiscussionQuestions([]);
        setSelectedEpisode(null);
        try {
            const results = await searchPodcastEpisodes({ query: searchQuery });
            setSearchResults(results);
        } catch (error) {
            console.error('Failed to search for podcasts:', error);
            toast({
                variant: 'destructive',
                title: 'Search Failed',
                description: 'Could not fetch podcast search results.',
            });
        } finally {
            setIsSearching(false);
        }
    };

    const handleSelectEpisode = (episode: PodcastEpisode) => {
        setSelectedEpisode(episode);
        setSearchResults([]);
        setSearchQuery(`${episode.podcastName} - ${episode.episodeTitle}`);
    };

    const handleGenerateQuestions = async () => {
        if (!selectedEpisode) return;

        setIsGenerating(true);
        setDiscussionQuestions([]);
        try {
            // In a real app, you'd fetch a real transcript. Here we use a placeholder.
            const fakeTranscript = `This episode, "${selectedEpisode.episodeTitle}" from "${selectedEpisode.podcastName}", discusses various interesting topics, providing deep insights and sparking curiosity.`;
            
            const result = await generateDiscussionQuestions({ 
                podcastName: selectedEpisode.podcastName,
                episodeTitle: selectedEpisode.episodeTitle,
                transcript: fakeTranscript
            });

            setDiscussionQuestions(result.questions);

        } catch (error) {
            console.error('Failed to generate questions:', error);
            toast({
                variant: 'destructive',
                title: 'Generation Failed',
                description: 'Could not generate discussion questions.',
            });
        } finally {
            setIsGenerating(false);
        }
    };


    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8 flex justify-center">
                    <div className="w-full max-w-4xl space-y-8">
                        <div className="text-center">
                            <div className="mx-auto bg-primary text-primary-foreground rounded-full p-3 w-fit mb-4">
                                <Sparkles className="w-10 h-10" />
                            </div>
                            <h1 className="font-headline text-4xl font-bold">AI Sandbox</h1>
                            <p className="text-muted-foreground text-lg mt-2">Generate discussion questions for your next club meeting.</p>
                        </div>

                        <Card>
                            <CardHeader>
                                <CardTitle>1. Find a Podcast Episode</CardTitle>
                                <CardDescription>Search for the episode you want to discuss.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex gap-2">
                                    <Input
                                        id="podcast-search"
                                        placeholder="Search by podcast or episode title..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                                    />
                                    <Button type="button" onClick={handleSearch} disabled={isSearching || !searchQuery}>
                                        {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                    </Button>
                                </div>

                                {searchResults.length > 0 && (
                                    <ScrollArea className="h-52 border rounded-md mt-4">
                                        <div className="p-2 space-y-1">
                                            {searchResults.map((episode) => (
                                                <div
                                                    key={episode.episodeTitle + episode.podcastName}
                                                    className="flex items-center gap-4 p-2 rounded-md hover:bg-muted cursor-pointer"
                                                    onClick={() => handleSelectEpisode(episode)}
                                                >
                                                    <Image
                                                        src={episode.artworkUrl}
                                                        alt={episode.podcastName}
                                                        width={40}
                                                        height={40}
                                                        className="rounded-md bg-muted"
                                                    />
                                                    <div>
                                                        <p className="font-semibold text-sm line-clamp-1">{episode.episodeTitle}</p>
                                                        <p className="text-xs text-muted-foreground">{episode.podcastName}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </ScrollArea>
                                )}
                            </CardContent>
                        </Card>

                        {selectedEpisode && (
                             <Card>
                                <CardHeader>
                                    <CardTitle>2. Generate Questions</CardTitle>
                                    <CardDescription>Click the button to generate questions for the selected episode.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="p-4 rounded-md bg-muted/50 border flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <Image
                                                src={selectedEpisode.artworkUrl}
                                                alt={selectedEpisode.podcastName}
                                                width={60}
                                                height={60}
                                                className="rounded-lg"
                                            />
                                            <div>
                                                <p className="font-semibold">{selectedEpisode.episodeTitle}</p>
                                                <p className="text-sm text-muted-foreground">{selectedEpisode.podcastName}</p>
                                            </div>
                                        </div>
                                        <Button onClick={handleGenerateQuestions} disabled={isGenerating}>
                                            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                                            Generate
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {(isGenerating || discussionQuestions.length > 0) && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <MessageCircleQuestion className="w-6 h-6" />
                                        Generated Discussion Questions
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {isGenerating ? (
                                        <div className="space-y-3">
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                <p>Generating... this may take a moment.</p>
                                            </div>
                                            <div className="space-y-2 pl-7">
                                                <div className="h-4 bg-muted rounded-full w-5/6 animate-pulse"></div>
                                                <div className="h-4 bg-muted rounded-full w-4/6 animate-pulse delay-75"></div>
                                                <div className="h-4 bg-muted rounded-full w-5/6 animate-pulse delay-150"></div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {discussionQuestions.map((q, index) => (
                                                <div key={index} className="flex gap-4 items-start">
                                                    <div className="flex-shrink-0 bg-primary/10 text-primary rounded-full h-8 w-8 flex items-center justify-center font-bold font-headline mt-1">
                                                        {index + 1}
                                                    </div>
                                                    <p className="text-foreground/90 leading-relaxed text-lg">{q}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
