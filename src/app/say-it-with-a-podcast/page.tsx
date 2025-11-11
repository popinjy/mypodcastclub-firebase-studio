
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
import { sendEmail } from '@/ai/flows/send-email-flow';
import type { PodcastEpisode } from '@/lib/types';
import Image from 'next/image';
import { Mail, Loader2, Search, Send, Music, User, X } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useUser } from '@/firebase';


export default function SayItWithAPodcastPage() {
    const { toast } = useToast();
    const router = useRouter();
    const { user } = useUser();

    const [recipientName, setRecipientName] = useState('');
    const [senderName, setSenderName] = useState('');
    const [recipient, setRecipient] = useState('');
    const [message, setMessage] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
    const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
    const [isSearching, setIsSearching] = useState(false);
    const [isSending, setIsSending] = useState(false);

    const resetForm = () => {
        setRecipientName('');
        setSenderName('');
        setRecipient('');
        setMessage('');
        setSearchQuery('');
        setSelectedEpisode(null);
        setSearchResults([]);
        setIsSending(false);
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
        
        if (!user) {
            toast({
                title: "Please Log In",
                description: "You need to be logged in to send a podcast greeting. Redirecting...",
                duration: 3000,
            });
            setTimeout(() => router.push('/login'), 2000);
            return;
        }

        if (!recipientName || !senderName || !recipient || !message || !selectedEpisode) {
            toast({
                variant: 'destructive',
                title: 'Missing Information',
                description: 'Please fill out all fields and select a podcast episode.',
            });
            return;
        }

        setIsSending(true);

        const podcastUrl = `${window.location.origin}/podcasts/${selectedEpisode.trackId}?collectionId=${selectedEpisode.collectionId}`;

        // Construct email body
        const emailBody = `
            <p>Hi ${recipientName},</p>
            <p>${senderName} sent you a message and a podcast recommendation:</p>
            <blockquote style="border-left: 2px solid #ccc; padding-left: 1rem; margin-left: 0; font-style: italic;">
                ${message}
            </blockquote>
            <p>Here is the recommended episode:</p>
            <div style="border: 1px solid #eee; padding: 1rem; border-radius: 8px; max-width: 400px; display: flex; align-items: center; gap: 1rem;">
                <img src="${selectedEpisode.artworkUrl}" alt="${selectedEpisode.podcastName}" width="80" height="80" style="border-radius: 4px;" />
                <div>
                    <h3 style="margin: 0; font-size: 1rem;">${selectedEpisode.episodeTitle}</h3>
                    <p style="margin: 0; font-size: 0.9rem; color: #555;">${selectedEpisode.podcastName}</p>
                    <a href="${podcastUrl}" style="display: inline-block; margin-top: 0.5rem; font-size: 0.9rem;">Listen Now</a>
                </div>
            </div>
            <br/>
            <p>Enjoy!</p>
        `;

        const { success } = await sendEmail({
            to: recipient,
            // NOTE: For SendGrid, 'from' must be a verified sender in your account.
            // Using a placeholder for now.
            from: 'noreply@clink-collective.com',
            subject: `${senderName} sent you a podcast recommendation!`,
            body: emailBody
        });

        if (success) {
            toast({
                title: "Podcast Greeting Sent!",
                description: `Your message and "${selectedEpisode.episodeTitle}" have been sent to ${recipientName}.`,
            });
            resetForm();
        } else {
             toast({
                variant: "destructive",
                title: "Failed to Send",
                description: "There was a problem sending your greeting. Please try again.",
            });
        }
        
        setIsSending(false);
    };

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
                            <CardDescription>Send a personal greeting with a podcast episode attached.</CardDescription>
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
                                    <Label htmlFor="recipient-email">Recipient's Email</Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                        <Input
                                            id="recipient-email"
                                            type="email"
                                            placeholder="friend@example.com"
                                            className="pl-10"
                                            value={recipient}
                                            onChange={(e) => setRecipient(e.target.value)}
                                            required
                                        />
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
                                    <Button type="submit" disabled={isSending || !selectedEpisode}>
                                        {isSending ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Sending...
                                            </>
                                        ) : (
                                            <>
                                                <Send className="mr-2 h-4 w-4" />
                                                Send Podcast Greeting
                                            </>
                                        )}
                                    </Button>
                                </CardFooter>
                            </form>
                        </CardContent>
                    </Card>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
