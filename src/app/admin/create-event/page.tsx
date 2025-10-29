'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useClubs } from '@/context/clubs-context';
import { ArrowLeft, CalendarIcon, Loader2, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { searchPodcastEpisodes, PodcastEpisode } from '@/ai/flows/search-podcasts-flow';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function CreateEventPage() {
  const { clubs } = useClubs();
  const { toast } = useToast();
  const router = useRouter();

  const [clubId, setClubId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState('');
  const [timeZone, setTimeZone] = useState('America/New_York');
  const [location, setLocation] = useState('');
  const [details, setDetails] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
  const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisode | null>(null);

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

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!clubId || !title || !date || !time || !selectedEpisode) {
      toast({
        variant: 'destructive',
        title: 'Missing Fields',
        description: 'Please fill out all required fields.',
      });
      return;
    }
    
    // In a real app, this would save to a database.
    console.log({
        clubId,
        title,
        date,
        time,
        timeZone,
        location,
        details,
        podcast: selectedEpisode,
    });

    toast({
      title: 'Event Created',
      description: `"${title}" has been scheduled for the club.`,
    });
    router.push('/admin');
  };

  const timezones = [
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Paris',
    'Asia/Tokyo',
  ];

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="flex items-center gap-4 mb-8">
            <Button asChild variant="outline" size="icon" className="h-8 w-8">
              <Link href="/admin">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">Back to Admin</span>
              </Link>
            </Button>
            <h1 className="text-3xl font-headline font-bold text-foreground">
              Create a New Event
            </h1>
          </div>
          <form onSubmit={handleSubmit}>
            <Card className="max-w-3xl mx-auto">
              <CardHeader>
                <CardTitle>Event Details</CardTitle>
                <CardDescription>Fill out the form below to schedule a new meeting for your club.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-2">
                  <Label htmlFor="club">Club</Label>
                  <Select onValueChange={setClubId} value={clubId} required>
                    <SelectTrigger id="club">
                      <SelectValue placeholder="Select a club..." />
                    </SelectTrigger>
                    <SelectContent>
                      {clubs.map(club => (
                        <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="title">Event Title</Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Discussing 'The Daily'" required />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="date">Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "justify-start text-left font-normal",
                            !date && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date ? format(date, "PPP") : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={setDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="time">Time</Label>
                    <Input id="time" type="time" value={time} onChange={e => setTime(e.target.value)} required />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="timezone">Time Zone</Label>
                    <Select onValueChange={setTimeZone} value={timeZone}>
                        <SelectTrigger id="timezone">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {timezones.map(tz => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
                        </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="location">Location (Optional)</Label>
                  <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g., Central Park Cafe or Virtual" />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="details">Event Details</Label>
                  <Textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Add any extra information about the meeting..." />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="podcast-search">Attach a Podcast Episode</Label>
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

              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => router.push('/admin')}>Cancel</Button>
                <Button type="submit">Create Event</Button>
              </CardFooter>
            </Card>
          </form>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
