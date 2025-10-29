
'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, notFound } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useClubs } from '@/context/clubs-context';
import type { ClubEvent, PodcastEpisode } from '@/lib/types';
import { ArrowLeft, Pencil, CalendarIcon, Loader2, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, parse } from 'date-fns';
import { cn } from '@/lib/utils';
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import { ScrollArea } from '@/components/ui/scroll-area';


export default function EditEventPage({ params }: { params: { eventId: string } }) {
  const { getEventById } = useClubs();
  const { toast } = useToast();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [event, setEvent] = useState<ClubEvent | null>(null);
  const [formData, setFormData] = useState<Partial<ClubEvent>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
  const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState('');


  useEffect(() => {
    const foundEvent = getEventById(params.eventId);
    if (foundEvent) {
      setEvent(foundEvent);
      setFormData(foundEvent);
      setSelectedEpisode({
          podcastName: foundEvent.podcastTitle,
          episodeTitle: foundEvent.podcastEpisodeTitle,
          artworkUrl: foundEvent.podcastArtworkUrl,
      });
      if (foundEvent.date) {
        setDate(foundEvent.date);
        setTime(format(foundEvent.date, 'HH:mm'));
      }
      setSearchQuery(`${foundEvent.podcastTitle} - ${foundEvent.podcastEpisodeTitle}`);
    }
    setIsLoading(false);
  }, [params.eventId, getEventById]);
  
  if (isLoading) {
     return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8">
            <div className="flex items-center justify-center pt-20">
              <Loader2 className="mr-2 h-8 w-8 animate-spin" />
              <p>Loading event details...</p>
            </div>
          </main>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (!event) {
    // This will render the not-found.tsx file if it exists, or a default 404 page.
    notFound();
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSearch = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    try {
      const results = await searchPodcastEpisodes({ query: searchQuery });
      setSearchResults(results);
    } catch (error) {
      console.error('Failed to search for podcasts:', error);
      toast({
        variant: 'destructive',
        title: 'Search Failed',
        description: 'Could not fetch podcast results.',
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


  const handleCancel = () => {
    setFormData(event);
    setSelectedEpisode({
        podcastName: event.podcastTitle,
        episodeTitle: event.podcastEpisodeTitle,
        artworkUrl: event.podcastArtworkUrl,
    });
    setDate(event.date);
    setTime(format(event.date, 'HH:mm'));
    setSearchQuery(`${event.podcastTitle} - ${event.podcastEpisodeTitle}`);
    setIsEditing(false);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Logic to update event will go here
    toast({
      title: "Event Updated",
      description: `"${formData.title}" has been successfully updated.`
    });
    setIsEditing(false);
  };
  
  const timezones = [
    'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
    'Europe/London', 'Europe/Paris', 'Asia/Tokyo',
  ];

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8 space-y-8">
           <div className="flex items-center gap-4">
            <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href="/admin/events">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Events</span>
              </Link>
            </Button>
            <h1 className="text-3xl font-headline font-bold text-foreground">
              Event Details
            </h1>
          </div>

          <form onSubmit={handleSubmit}>
            <Card className="max-w-3xl mx-auto">
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle>View/Edit Event</CardTitle>
                  <CardDescription>View or modify the event details below.</CardDescription>
                </div>
                 {!isEditing && (
                    <Button variant="outline" size="icon" onClick={() => setIsEditing(true)}>
                        <Pencil className="h-4 w-4" />
                        <span className="sr-only">Edit Event</span>
                    </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                <fieldset disabled={!isEditing} className="space-y-6">
                    <div className="grid gap-2">
                        <Label htmlFor="club">Club</Label>
                        {/* Club selection is typically not editable */}
                        <Input id="club" value={event.clubName} readOnly className="bg-muted/50" />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="title">Event Title</Label>
                        <Input id="title" name="title" value={formData.title || ''} onChange={handleInputChange} required />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="grid gap-2">
                        <Label htmlFor="date">Date</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn("justify-start text-left font-normal", !date && "text-muted-foreground")}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date ? format(date, "PPP") : <span>Pick a date</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                            <CalendarComponent mode="single" selected={date} onSelect={setDate} initialFocus />
                            </PopoverContent>
                        </Popover>
                        </div>
                        <div className="grid gap-2">
                        <Label htmlFor="time">Time</Label>
                        <Input id="time" type="time" value={time} onChange={e => setTime(e.target.value)} required />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="location">Location (Optional)</Label>
                        <Input id="location" name="location" value={formData.location || ''} onChange={handleInputChange} placeholder="e.g., Central Park Cafe or Virtual" />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="details">Event Details</Label>
                        <Textarea id="details" name="details" value={formData.details || ''} onChange={handleInputChange} placeholder="Add any extra information about the meeting..." />
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="podcast-search">Attached Podcast Episode</Label>
                        <div className="flex gap-2">
                        <Input
                            id="podcast-search"
                            placeholder="Search for a podcast episode..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSearch(); } }}
                        />
                        <Button type="button" onClick={handleSearch} disabled={isSearching || !searchQuery}>
                            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        </Button>
                        </div>

                        {searchResults.length > 0 && (
                        <ScrollArea className="h-48 border rounded-md">
                            <div className="p-2 space-y-1">
                            {searchResults.map((episode) => (
                                <div
                                key={episode.episodeTitle + episode.podcastName}
                                className="flex items-center gap-4 p-2 rounded-md hover:bg-muted cursor-pointer"
                                onClick={() => handleSelectEpisode(episode)}
                                >
                                <Image src={episode.artworkUrl} alt={episode.podcastName} width={40} height={40} className="rounded-md bg-muted" />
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
                        <div className="p-3 rounded-md bg-muted/50 border flex items-center gap-4">
                            <Image src={selectedEpisode.artworkUrl} alt={selectedEpisode.podcastName} width={50} height={50} className="rounded-lg" />
                            <div>
                            <p className="text-sm text-muted-foreground">Selected Episode:</p>
                            <p className="font-semibold">{selectedEpisode.episodeTitle}</p>
                            <p className="text-sm text-muted-foreground">{selectedEpisode.podcastName}</p>
                            </div>
                        </div>
                        )}
                    </div>
                </fieldset>
              </CardContent>
              {isEditing && (
                <CardFooter className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
                    <Button type="submit">Save Changes</Button>
                </CardFooter>
              )}
            </Card>
          </form>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
