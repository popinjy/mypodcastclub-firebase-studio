
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import type { PodcastEpisode } from '@/lib/types';
import Image from 'next/image';
import { Mail, Loader2, Search, Send, Music, User, X, Link as LinkIcon, Copy } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function SayItWithAPodcastPage() {
    const { toast } = useToast();
    const router = useRouter();

    const [recipientName, setRecipientName] = useState('');
    const [senderName, setSenderName] = useState('');
    const [message, setMessage] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
    const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedLink, setGeneratedLink] = useState('');
    const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);

    const resetForm = () => {
        setRecipientName('');
        setSenderName('');
        setMessage('');
        setSearchQuery('');
        setSelectedEpisode(null);
        setSearchResults([]);
        setIsGenerating(false);
        setGeneratedLink('');
    };

    const handleCancel = () => {
        resetForm();
        router.push('/');
    };

    const handleSearch = async () => {
        if (!searchQuery) return;
        setIsSearching(true);
        try {
            const results = await searchPodcastEpisodes({ query: searchQuery });
            setSearchResults(results);
            setSelectedEpisode(null);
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
    
    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        
        if (!recipientName || !senderName || !message || !selectedEpisode) {
            toast({
                variant: 'destructive',
                title: 'Missing Information',
                description: 'Please fill out all fields and select a podcast episode.',
            });
            return;
        }

        setIsGenerating(true);

        const params = new URLSearchParams({
            recipient: recipientName,
            sender: senderName,
            message: message,
            episodeTitle: selectedEpisode.episodeTitle,
            podcastName: selectedEpisode.podcastName,
            artworkUrl: selectedEpisode.artworkUrl,
            trackId: selectedEpisode.trackId.toString(),
            collectionId: selectedEpisode.collectionId.toString(),
        });

        const shareUrl = `${window.location.origin}/say-it-with-a-podcast/view?${params.toString()}`;
        
        setGeneratedLink(shareUrl);
        setIsLinkDialogOpen(true);
        setIsGenerating(false);
    };

    const copyLinkToClipboard = () => {
        navigator.clipboard.writeText(generatedLink).then(() => {
            toast({ title: 'Link Copied!', description: 'Greeting link copied to your clipboard.' });
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            toast({ variant: 'destructive', title: 'Failed to copy link.' });
        });
    }

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <AppHeader />
                <main className="p-4 sm:p-6 lg:p-8 flex justify-center">
                    <Card className="w-full max-w-2xl">
                        <CardHeader className="text-center">
                            <div className="mx-auto bg-primary text-primary-foreground rounded-full p-3 w-fit mb-2">
                                <Music className="w-8 h-8" />
                            </div>
                            <CardTitle className="font-headline text-3xl">Say it with a Podcast</CardTitle>
                            <CardDescription>Create a personal greeting card with a podcast episode attached.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div className="grid gap-2">
                                        <Label htmlFor="sender-name">Your Name</Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                            <Input
                                                id="sender-name"
                                                placeholder="John Doe"
                                                className="pl-10"
                                                value={senderName}
                                                onChange={(e) => setSenderName(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="recipient-name">Recipient's Name</Label>
                                        <div className="relative">
                                            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                            <Input
                                                id="recipient-name"
                                                placeholder="Jane Doe"
                                                className="pl-10"
                                                value={recipientName}
                                                onChange={(e) => setRecipientName(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="grid gap-2">
                                    <Label htmlFor="message">Your Message</Label>
                                    <Textarea
                                        id="message"
                                        placeholder="Write a short message... e.g., 'Thought you might like this!'"
                                        rows={4}
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="podcast-search">Search for a Podcast Episode</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="podcast-search"
                                            placeholder="Search by podcast or episode title..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                                        />
                                        <Button type="button" onClick={handleSearch} disabled={isSearching || !searchQuery}>
                                            {isSearching ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Search className="h-4 w-4" />
                                            )}
                                        </Button>
                                    </div>
                                </div>
                                 {searchResults.length > 0 && (
                                    <ScrollArea className="h-48 border rounded-md">
                                        <div className="p-2 space-y-1">
                                            {searchResults.map((episode) => (
                                                <div
                                                    key={episode.trackId}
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

                                {selectedEpisode && (
                                    <div className="relative p-4 rounded-md bg-muted/50 border flex items-center gap-4">
                                        <Image
                                            src={selectedEpisode.artworkUrl}
                                            alt={selectedEpisode.podcastName}
                                            width={60}
                                            height={60}
                                            className="rounded-lg"
                                        />
                                        <div>
                                            <p className="text-sm text-muted-foreground">Selected Episode:</p>
                                            <p className="font-semibold">{selectedEpisode.episodeTitle}</p>
                                            <p className="text-sm text-muted-foreground">{selectedEpisode.podcastName}</p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="absolute top-2 right-2 h-7 w-7"
                                            onClick={() => {
                                                setSelectedEpisode(null);
                                                setSearchQuery('');
                                            }}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                )}
                                <CardFooter className="flex justify-end gap-2 p-0 pt-6">
                                    <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
                                    <Button type="submit" disabled={isGenerating || !selectedEpisode}>
                                        {isGenerating ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Generating...
                                            </>
                                        ) : (
                                            <>
                                                <LinkIcon className="mr-2 h-4 w-4" />
                                                Generate Share Link
                                            </>
                                        )}
                                    </Button>
                                </CardFooter>
                            </form>
                        </CardContent>
                    </Card>
                </main>
                <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Your Greeting Link is Ready!</DialogTitle>
                            <DialogDescription>
                                Copy the link below and share it with your friend.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="flex items-center space-x-2">
                            <div className="grid flex-1 gap-2">
                                <Label htmlFor="link" className="sr-only">
                                Link
                                </Label>
                                <Input
                                id="link"
                                value={generatedLink}
                                readOnly
                                />
                            </div>
                            <Button type="button" size="icon" className="px-3" onClick={copyLinkToClipboard}>
                                <span className="sr-only">Copy</span>
                                <Copy className="h-4 w-4" />
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            </SidebarInset>
        </SidebarProvider>
    );
}

    