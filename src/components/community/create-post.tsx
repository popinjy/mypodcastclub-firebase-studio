'use client';

import { useState } from 'react';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { CommunityPost } from '@/lib/types';
import { Send, LogIn, Loader2 } from 'lucide-react';
import Link from 'next/link';

export function CreatePost() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const [topic, setTopic] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore) {
      toast({ title: 'Please log in to post.', variant: 'destructive' });
      router.push('/login');
      return;
    }
    if (!topic.trim()) {
      toast({ title: 'Your post cannot be empty.', variant: 'destructive' });
      return;
    }

    setIsPosting(true);

    try {
        // Fetch user's associated clubs
        const clubsCollection = collection(firestore, 'clubs');
        const memberQuery = query(clubsCollection, where(`members.${user.uid}`, 'in', ['owner', 'member']));
        const followerQuery = query(clubsCollection, where(`followers.${user.uid}`, '==', true));

        const [memberClubsSnapshot, followerClubsSnapshot] = await Promise.all([
            getDocs(memberQuery),
            getDocs(followerQuery)
        ]);

        const clubIds = new Set<string>();
        memberClubsSnapshot.forEach(doc => clubIds.add(doc.id));
        followerClubsSnapshot.forEach(doc => clubIds.add(doc.id));
        
        const authorName = user.displayName || user.email || 'Anonymous';

        const newPost: Omit<CommunityPost, 'id'> = {
          authorId: user.uid,
          author: {
            name: authorName,
            avatarUrl: user.photoURL || '',
          },
          topic,
          timestamp: serverTimestamp(),
          replyCount: 0,
          visibleToClubIds: Array.from(clubIds),
        };

        addDocumentNonBlocking(collection(firestore, 'communityPosts'), newPost);
        setTopic('');
        toast({ title: 'Post Created!', description: 'Your request for recommendations is now live.' });
    } catch (error) {
        console.error("Error creating post:", error);
        toast({ title: 'Error', description: 'Could not create post.', variant: 'destructive' });
    } finally {
        setIsPosting(false);
    }
  };

  if (!user) {
    return (
      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <p className="text-muted-foreground">Log in to ask for recommendations</p>
          <Button asChild>
            <Link href="/login?redirect=/community">
              <LogIn className="mr-2" />
              Log In
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-4">
        <form onSubmit={handleCreatePost} className="flex items-start gap-3">
          <Avatar className="h-10 w-10 border">
            <AvatarImage src={user.photoURL || undefined} />
            <AvatarFallback>{user.displayName?.charAt(0) || user.email?.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 flex items-start gap-2">
            <Textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="What kind of podcast are you looking for? e.g., 'Looking for a good weekly tech news podcast...'"
              className="w-full border-0 shadow-none focus-visible:ring-0 px-0 resize-none"
              rows={2}
            />
            <Button type="submit" disabled={!topic.trim() || isPosting}>
                {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Post
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
