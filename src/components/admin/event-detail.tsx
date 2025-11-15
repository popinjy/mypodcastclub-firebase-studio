
'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound, useParams, useRouter } from 'next/navigation';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar as CalendarIcon, Clock, MapPin, Podcast, Link as LinkIcon, Trash2, Pencil, Search, X, Loader2, Users, Check, XCircle, HelpCircle, UserX as UserXIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useDoc, useFirestore, useMemoFirebase, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import type { Club, ClubEvent, PodcastEpisode, UserProfile, PublicEvent } from '@/lib/types';
import { doc, writeBatch } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { LocationAutocompleteInput } from '@/components/admin/location-autocomplete-input';
import { searchPodcastEpisodes } from '@/ai/flows/search-podcasts-flow';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { cn } from '@/lib/utils';

const MAX_PODCASTS = 3;
const hours = Array.from({ length: 12 }, (_, i) => (i + 1).toString());
const minutes = ['00', '15', '30', '45'];
const timezoneMap: { [key: string]: string } = {
  "America/New_York": "ET",
  "America/Chicago": "CT",
  "America/Denver": "MT",
  "America/Los_Angeles": "PT",
  "Europe/London": "GMT",
};

function AttendeeListItem({ userId }: { userId: string }) {
    const firestore = useFirestore();
    const userRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return doc(firestore, 'users', userId);
    }, [firestore, userId]);
    
    const { data: userProfile, isLoading } = useDoc<UserProfile>(userRef);

    if (isLoading || !userProfile) {
        return <div className="h-10 w-full bg-muted rounded-md animate-pulse" />;
    }

    return (
        <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
                <AvatarImage src={userProfile.avatarUrl} />
                <AvatarFallback>{userProfile.name?.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="font-medium text-sm">{userProfile.name}</span>
        </div>
    )
}

export function AdminEventDetail({ eventId }: { eventId: string }) {
    const router = useRouter();
    const { toast } = useToast();
    const firestore = useFirestore();

    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<Partial<ClubEvent>>({});
    const [date, setDate] = useState<Date>();
    const [ampm, setAmpm] = useState<'AM' | 'PM'>('PM');
    const [location, setLocation] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<PodcastEpisode[]>([]);
    const [selectedEpisodes, setSelectedEpisodes] = useState<ClubEvent['podcastEpisodes']>([]);
    const [isSearching, setIsSearching] = useState(false);

    const eventRef = useMemoFirebase(() => {
        if (!firestore || !eventId) return null;
        return doc(firestore, 'events', eventId);
    }, [firestore, eventId]);

    const { data: event, isLoading: isLoadingEvent, error } = useDoc<ClubEvent>(eventRef);
    
    const clubRef = useMemoFirebase(() => {
        if (!firestore || !event?.clubId) return null;
        return doc(firestore, 'clubs', event.clubId);
    }, [firestore, event]);

    const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);
    
    useEffect(() => {
        if (event) {
            const [hour24, minuteStr] = event.time.split(':');
            const hour24Num = parseInt(hour24, 10);
            const eventAmpm = hour24Num >= 12 ? 'PM' : 'AM';
            let hour12 = hour24Num % 12;
            if (hour12 === 0) hour12 = 12;

            setFormData({
                ...event, 
                hour: hour12.toString(), 
                minute: minuteStr,
            });
            setDate(event.date?.toDate());
            setAmpm(eventAmpm);
            setLocation(event.location || '');
            setSelectedEpisodes(event.podcastEpisodes || []);
        }
    }, [event]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectChange = (name: string, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    }

    const handleSearch = async () => {
        if (!searchQuery) return;
        setIsSearching(true);
        try {
            const results = await searchPodcastEpisodes({ query: searchQuery });
            setSearchResults(results);
        } catch (error) {
            console.error('Failed to search for podcasts:', error);
            toast({ variant: 'destructive', title: 'Search Failed' });
        } finally {
            setIsSearching(false);
        }
    };

    const handleSelectEpisode = (episode: PodcastEpisode) => {
        if (selectedEpisodes && selectedEpisodes.length < MAX_PODCASTS) {
            setSelectedEpisodes(prev => [...(prev || []), {
                podcastName: episode.podcastName,
                episodeTitle: episode.episodeTitle,
                artworkUrl: episode.artworkUrl,
                trackId: episode.trackId,
                collectionId: episode.collectionId,
            }]);
        } else {
            toast({ variant: 'destructive', title: `You can select a maximum of ${MAX_PODCASTS} episodes.`});
        }
        setSearchResults([]);
        setSearchQuery('');
    };

    const handleRemoveEpisode = (indexToRemove: number) => {
        setSelectedEpisodes(prev => prev?.filter((_, index) => index !== indexToRemove));
    };

    const handleCancel = () => {
        if (event) {
            const [hour24, minuteStr] = event.time.split(':');
            const hour24Num = parseInt(hour24, 10);
            const eventAmpm = hour24Num >= 12 ? 'PM' : 'AM';
            let hour12 = hour24Num % 12;
            if (hour12 === 0) hour12 = 12;

            setFormData({
                ...event, 
                hour: hour12.toString(), 
                minute: minuteStr,
            });
            setDate(event.date?.toDate());
            setAmpm(eventAmpm);
            setLocation(event.location || '');
            setSelectedEpisodes(event.podcastEpisodes || []);
        }
        setIsEditing(false);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!firestore || !event || !eventRef || !formData.hour || !formData.minute) return;

        let hour24 = parseInt(formData.hour, 10);
        if (ampm === 'PM' && hour24 !== 12) {
            hour24 += 12;
        } else if (ampm === 'AM' && hour24 === 12) {
            hour24 = 0;
        }

        const time = `${hour24.toString().padStart(2, '0')}:${formData.minute}`;
        
        const updatePayload: Partial<ClubEvent> = {
            ...formData,
            time,
            date: date,
            location: location,
            podcastEpisodes: selectedEpisodes,
        };
        // remove form-only fields from payload
        delete updatePayload.hour;
        delete updatePayload.minute;

        const publicEventPayload: Partial<PublicEvent> = {
          clubId: club?.id,
          clubName: club?.name,
          title: formData.title,
          date: date,
          time: time,
          timezone: formData.timezone,
          location: location,
          virtualLink: formData.virtualLink,
          podcastEpisodes: selectedEpisodes,
        };

        const batch = writeBatch(firestore);
        const publicEventRef = doc(firestore, 'publicEvents', event.id);

        batch.update(eventRef, updatePayload);
        batch.update(publicEventRef, publicEventPayload);
        
        try {
            await batch.commit();
            toast({
                title: "Event Updated",
                description: `"${formData.title}" has been successfully updated.`
            });
            setIsEditing(false);
        } catch (error) {
            console.error("Error updating event:", error);
            toast({
                variant: "destructive",
                title: "Update Failed",
                description: "There was an error saving the event."
            });
        }
    };
    
    const handleDeleteEvent = async () => {
        if (!firestore || !event || !eventRef) return;

        const batch = writeBatch(firestore);
        const publicEventRef = doc(firestore, 'publicEvents', event.id);
        
        batch.delete(eventRef);
        batch.delete(publicEventRef);

        try {
            await batch.commit();
            toast({
                variant: "destructive",
                title: "Event Deleted",
                description: `The event "${event.title}" has been permanently deleted.`
            });
            router.push('/admin/events');
        } catch (error) {
            console.error("Error deleting event:", error);
            toast({
                variant: "destructive",
                title: "Deletion Failed",
                description: "There was a problem deleting the event."
            });
        }
    }
    
    const formatTime = (time: string, timezone?: string) => {
        if (!time) return '';
        const [hourStr, minuteStr] = time.split(':');
        let hour = parseInt(hourStr, 10);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12;
        hour = hour ? hour : 12; // the hour '0' should be '12'
        const formattedHour = hour.toString();
        const timezoneDisplay = timezone && timezoneMap[timezone] ? ` ${timezoneMap[timezone]}` : '';
        return `${formattedHour}:${minuteStr} ${ampm}${timezoneDisplay}`;
    };

    const { rsvpTotals, attendeeIds } = useMemo(() => {
        if (!event?.rsvps) return { rsvpTotals: { going: 0, maybe: 0, 'not-going': 0, noReply: club?.memberCount || 0 }, attendeeIds: [] };

        const totals = { going: 0, maybe: 0, 'not-going': 0 };
        const going: string[] = [];

        Object.entries(event.rsvps).forEach(([userId, status]) => {
            if (status === 'going') {
                totals.going++;
                going.push(userId);
            } else if (status === 'maybe') {
                totals.maybe++;
            } else if (status === 'not-going') {
                totals['not-going']++;
            }
        });
        
        const respondedCount = totals.going + totals.maybe + totals['not-going'];
        const noReply = (club?.memberCount || 0) - respondedCount;

        return { rsvpTotals: { ...totals, noReply }, attendeeIds: going };
    }, [event, club]);


    if (isLoadingEvent || isLoadingClub) {
        return (
             <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 sm:p-6 lg:p-8">
                        <div className="flex justify-center items-center h-64">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    </main>
                </SidebarInset>
            </SidebarProvider>
        )
    }

    if (!event) {
        if (!isLoadingEvent && (error || !event)) {
             return (
                <SidebarProvider>
                    <AppSidebar />
                    <SidebarInset>
                        <AppHeader />
                         <main className="p-4 sm:p-6 lg:p-8 text-center">
                            <h1 className="text-2xl font-bold">Event Not Found</h1>
                            <p className="text-muted-foreground mt-2">The event you are looking for does not exist or has been removed.</p>
                            <Button asChild className="mt-4">
                                <Link href="/admin/events">Return to Events</Link>
                            </Button>
                        </main>
                    </SidebarInset>
                </SidebarProvider>
            )
        }
        return null;
    }
  
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
            <form onSubmit={handleSubmit}>
                <div className="flex items-start justify-between gap-4 mb-8">
                    <div className="flex items-center gap-4">
                        <Button asChild variant="outline" size="icon" className="h-8 w-8 flex-shrink-0">
                            <Link href="/admin/events">
                                <ArrowLeft className="h-4 w-4" />
                                <span className="sr-only">Back to Events</span>
                            </Link>
                        </Button>
                        <div>
                            {isEditing ? (
                                <Input name="title" value={formData.title || ''} onChange={handleInputChange} className="text-3xl font-bold h-auto p-0 border-none shadow-none focus-visible:ring-0 font-headline" />
                            ) : (
                                <h1 className="text-3xl font-headline font-bold text-foreground">
                                    {event.title}
                                </h1>
                            )}
                            <p className="text-muted-foreground">Event Details for {event.clubName}</p>
                        </div>
                    </div>
                     <div className="flex gap-2">
                        {isEditing ? (
                            <>
                                <Button type="button" variant="outline" onClick={handleCancel}>Cancel</Button>
                                <Button type="submit">Save Changes</Button>
                            </>
                        ) : (
                            <Button type="button" variant="outline" size="icon" onClick={() => setIsEditing(true)}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Event</span>
                            </Button>
                        )}
                    </div>
                </div>

                <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><CalendarIcon className="h-5 w-5"/> Date & Time</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <p className="font-medium">Date</p>
                                    {isEditing ? (
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button variant="outline" className="w-full justify-start text-left font-normal">
                                                    {date ? format(date, 'PPP') : <span>Pick a date</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent side="bottom" className="w-auto p-0 z-[100]" align="start">
                                                <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
                                            </PopoverContent>
                                        </Popover>
                                    ) : (
                                        <p className="text-muted-foreground">{event.date?.toDate().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                    )}
                                </div>
                                <div>
                                    <p className="font-medium">Time</p>
                                    {isEditing ? (
                                        <div className="flex gap-2">
                                            <Select name="hour" value={formData.hour} onValueChange={(value) => handleSelectChange('hour', value)}>
                                                <SelectTrigger><SelectValue /></SelectTrigger>
                                                <SelectContent>
                                                    {hours.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            <Select name="minute" value={formData.minute} onValueChange={(value) => handleSelectChange('minute', value)}>
                                                <SelectTrigger><SelectValue/></SelectTrigger>
                                                <SelectContent>
                                                    {minutes.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            <RadioGroup value={ampm} onValueChange={(value: 'AM' | 'PM') => setAmpm(value)} className="flex items-center gap-1 rounded-md border border-input">
                                                <Label htmlFor="am-edit" className={cn("px-2 py-1.5 cursor-pointer text-xs", ampm === 'AM' && "bg-muted rounded-md")}>AM</Label>
                                                <RadioGroupItem value="AM" id="am-edit" className="sr-only"/>
                                                
                                                <Label htmlFor="pm-edit" className={cn("px-2 py-1.5 cursor-pointer text-xs", ampm === 'PM' && "bg-muted rounded-md")}>PM</Label>
                                                <RadioGroupItem value="PM" id="pm-edit" className="sr-only"/>
                                            </RadioGroup>
                                        </div>
                                    ) : (
                                        <p className="text-muted-foreground">{formatTime(event.time, event.timezone)}</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5" /> Location & Links</CardTitle>
                            </CardHeader>
                             <CardContent className="space-y-4">
                                <div>
                                    <p className="font-medium">Location</p>
                                    {isEditing ? (
                                        <LocationAutocompleteInput value={location} onChange={setLocation} />
                                    ) : (
                                            <p className="text-muted-foreground">{event.location || 'Not specified'}</p>
                                    )}
                                </div>
                                <div>
                                    <p className="font-medium">Virtual Link</p>
                                    {isEditing ? (
                                            <Input name="virtualLink" value={formData.virtualLink || ''} onChange={handleInputChange} placeholder="https://..." />
                                    ) : (
                                            event.virtualLink ? <a href={event.virtualLink} target="_blank" rel="noopener noreferrer" className="text-primary underline truncate block">{event.virtualLink}</a> : <p className="text-muted-foreground">Not specified</p>
                                    )}
                                </div>
                             </CardContent>
                        </Card>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                        <div className="lg:col-span-3 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Event Details</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {isEditing ? (
                                        <Textarea name="details" value={formData.details || ''} onChange={handleInputChange} className="min-h-[100px]" placeholder="Describe the event... (Optional)"/>
                                    ) : (
                                        <p className="text-muted-foreground">{event.details || 'No details provided.'}</p>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Featured Podcasts</CardTitle>
                                </CardHeader>
                                <CardContent>
                                {isEditing ? (
                                    <div className="space-y-4">
                                        {selectedEpisodes && selectedEpisodes.map((episode, index) => (
                                            <div key={index} className="relative p-2 rounded-md bg-muted border flex items-center gap-4">
                                                <Image src={episode.artworkUrl} alt={episode.podcastName || ''} width={40} height={40} className="rounded-lg" />
                                                <div>
                                                    <p className="font-semibold text-sm">{episode.episodeTitle}</p>
                                                    <p className="text-xs text-muted-foreground">{episode.podcastName}</p>
                                                </div>
                                                <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-7 w-7" onClick={() => handleRemoveEpisode(index)}>
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ))}
                                        {(!selectedEpisodes || selectedEpisodes.length < MAX_PODCASTS) && (
                                        <>
                                            <div className="flex gap-2">
                                                <Input placeholder="Search to add episode..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())} />
                                                <Button type="button" onClick={handleSearch} disabled={isSearching || !searchQuery} size="icon">
                                                    {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                                </Button>
                                            </div>
                                            {searchResults.length > 0 && (
                                                <ScrollArea className="h-40 border rounded-md">
                                                    <div className="p-2 space-y-1">
                                                        {searchResults.map((episode) => (
                                                            <div key={episode.trackId} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer" onClick={() => handleSelectEpisode(episode)}>
                                                                <Image src={episode.artworkUrl} alt={episode.podcastName || ''} width={32} height={32} className="rounded-md bg-muted" />
                                                                <div>
                                                                    <p className="font-semibold text-xs line-clamp-1">{episode.episodeTitle}</p>
                                                                    <p className="text-xs text-muted-foreground">{episode.podcastName}</p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </ScrollArea>
                                            )}
                                        </>
                                        )}
                                    </div>
                                ) : (
                                    event.podcastEpisodes && event.podcastEpisodes.length > 0 ? (
                                    <div className="space-y-4">
                                        {event.podcastEpisodes.map((episode, index) => {
                                            const detailsUrl = `/podcasts/${episode.trackId}?collectionId=${episode.collectionId}`;
                                            return (
                                            <Link key={index} href={detailsUrl}>
                                                <div className="flex items-center gap-4 p-4 rounded-md border bg-muted/50 hover:bg-muted transition-colors">
                                                    <Image src={episode.artworkUrl} alt={episode.podcastName || ''} width={80} height={80} className="rounded-md" />
                                                    <div>
                                                        <h3 className="font-semibold">{episode.episodeTitle}</h3>
                                                        <p className="text-sm text-muted-foreground">{episode.podcastName}</p>
                                                    </div>
                                                </div>
                                            </Link>
                                        );
                                        })}
                                    </div>
                                    ) : <p className="text-muted-foreground text-center py-4">No featured podcasts.</p>
                                )}
                                </CardContent>
                            </Card>
                        </div>
                        <div className="lg:col-span-2 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Users className="h-5 w-5" />
                                        Attendance
                                    </CardTitle>
                                    <CardDescription>Total club members: {club?.memberCount || 0}</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4 text-center">
                                        <div className="rounded-lg border p-3">
                                            <p className="text-2xl font-bold">{rsvpTotals.going}</p>
                                            <p className="text-sm font-medium text-muted-foreground flex items-center justify-center gap-1"><Check className="h-4 w-4 text-green-500" /> Going</p>
                                        </div>
                                        <div className="rounded-lg border p-3">
                                            <p className="text-2xl font-bold">{rsvpTotals.maybe}</p>
                                            <p className="text-sm font-medium text-muted-foreground flex items-center justify-center gap-1"><HelpCircle className="h-4 w-4 text-yellow-500" /> Maybe</p>
                                        </div>
                                        <div className="rounded-lg border p-3">
                                            <p className="text-2xl font-bold">{rsvpTotals['not-going']}</p>
                                            <p className="text-sm font-medium text-muted-foreground flex items-center justify-center gap-1"><XCircle className="h-4 w-4 text-red-500" /> Not Going</p>
                                        </div>
                                        <div className="rounded-lg border p-3">
                                            <p className="text-2xl font-bold">{rsvpTotals.noReply}</p>
                                            <p className="text-sm font-medium text-muted-foreground flex items-center justify-center gap-1"><UserXIcon className="h-4 w-4" /> No Reply</p>
                                        </div>
                                    </div>
                                    <h4 className="font-medium pt-2 border-t">"Going" List:</h4>
                                    {attendeeIds.length > 0 ? (
                                        <div className="space-y-3">
                                            {attendeeIds.map(userId => (
                                                <AttendeeListItem key={userId} userId={userId} />
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-muted-foreground text-sm text-center py-2">No one has RSVP'd as "Going" yet.</p>
                                    )}
                                </CardContent>
                            </Card>

                            {isEditing && (
                                <Card className="border-destructive">
                                    <CardHeader>
                                        <CardTitle className="text-destructive">Danger Zone</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive">
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    Delete Event
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This action cannot be undone. This will permanently delete the event "{event.title}".
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={handleDeleteEvent}>Yes, delete event</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    </div>
                </div>
            </form>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
