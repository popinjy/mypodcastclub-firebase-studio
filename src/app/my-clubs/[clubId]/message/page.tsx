
'use client';

import { useState } from 'react';
import { useParams, useRouter, notFound } from 'next/navigation';
import Link from 'next/link';
import { useFirestore, useDoc, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { Club } from '@/lib/types';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ArrowLeft, Send, Users, User, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';

export default function ClubMessagePage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const clubId = params.clubId as string;

  const [recipient, setRecipient] = useState('all-members');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const clubRef = useMemoFirebase(() => {
    if (!firestore || !clubId) return null;
    return doc(firestore, 'clubs', clubId);
  }, [firestore, clubId]);

  const { data: club, isLoading: isLoadingClub } = useDoc<Club>(clubRef);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !message) {
      toast({ variant: 'destructive', title: 'Missing fields', description: 'Please provide a subject and message.' });
      return;
    }

    setIsSending(true);
    // Simulate sending a message
    console.log('Sending message:', {
      clubId,
      recipient,
      subject,
      message,
    });
    await new Promise(resolve => setTimeout(resolve, 1500));

    setIsSending(false);
    toast({ title: 'Message Sent!', description: 'Your message has been sent to the selected recipients.' });
    router.push(`/my-clubs/${clubId}`);
  };

  if (isLoadingClub || isUserLoading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <AppHeader />
          <main className="p-4 sm:p-6 lg:p-8 flex justify-center items-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </main>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (!club) {
    notFound();
  }
  
  const userRole = (user && club.members && club.members[user.uid]) ? (club.ownerId === user.uid ? 'owner' : 'member') : 'visitor';

  if (userRole === 'visitor') {
      // Or a more specific "access denied" page
      notFound();
  }

  const isOwner = userRole === 'owner';

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppHeader />
        <main className="p-4 sm:p-6 lg:p-8">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-4 mb-8">
              <Button asChild variant="outline" size="icon" className="h-8 w-8">
                <Link href={`/my-clubs/${clubId}`}>
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Club</span>
                </Link>
              </Button>
              <div>
                <h1 className="text-3xl font-headline font-bold">Send Message</h1>
                <p className="text-muted-foreground">To members of {club.name}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit}>
              <Card>
                <CardHeader>
                  <CardTitle>Compose Message</CardTitle>
                  <CardDescription>Select recipients and write your announcement or question.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label>To:</Label>
                    <RadioGroup value={recipient} onValueChange={setRecipient}>
                      <div className="flex items-center space-x-2 p-3 rounded-md border data-[state=checked]:border-primary">
                        <RadioGroupItem value="all-members" id="all-members" />
                        <Label htmlFor="all-members" className="flex items-center gap-2 cursor-pointer">
                          <Users className="h-5 w-5" />
                          <div>
                            <p>All Members</p>
                            <p className="text-xs text-muted-foreground">Send to everyone in the club.</p>
                          </div>
                        </Label>
                      </div>
                      {isOwner ? null : (
                        <div className="flex items-center space-x-2 p-3 rounded-md border data-[state=checked]:border-primary">
                          <RadioGroupItem value="owner-only" id="owner-only" />
                          <Label htmlFor="owner-only" className="flex items-center gap-2 cursor-pointer">
                            <User className="h-5 w-5" />
                             <div>
                                <p>Club Owner Only</p>
                                <p className="text-xs text-muted-foreground">Send a private message to the club owner.</p>
                            </div>
                          </Label>
                        </div>
                      )}
                    </RadioGroup>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject</Label>
                    <Input id="subject" value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g., Next Week's Meeting" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message-body">Message</Label>
                    <Textarea id="message-body" value={message} onChange={e => setMessage(e.target.value)} placeholder="Write your message here..." rows={8} required />
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button type="submit" disabled={isSending}>
                    {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                    Send Message
                  </Button>
                </CardFooter>
              </Card>
            </form>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
