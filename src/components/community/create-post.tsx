
'use client';

import { useState } from 'react';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { CommunityPost } from '@/lib/types';
import { Send, LogIn, Loader2, Edit } from 'lucide-react';
import Link from 'next/link';

export function CreatePost() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const [topic, setTopic] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore) {
      // This should ideally not happen if button is disabled, but as a safeguard.
      toast({ title: 'Please log in to post.', variant: 'destructive' });
      router.push('/login?redirect=/community');
      return;
    }
    if (!topic.trim()) {
      toast({ title: 'Your post cannot be empty.', variant: 'destructive' });
      return;
    }

    setIsPosting(true);

    try {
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
          type: 'post',
          isPublic: true, // Make all new posts public by default
        };

        addDocumentNonBlocking(collection(firestore, 'communityPosts'), newPost);
        setTopic('');
        setIsFocused(false);
        toast({ title: 'Post Created!', description: 'Your request for recommendations is now live.' });
    } catch (error) {
        console.error("Error creating post:", error);
        toast({ title: 'Error', description: 'Could not create post.', variant: 'destructive' });
    } finally {
        setIsPosting(false);
    }
  };

  const handleLoginClick = () => {
    router.push('/login?redirect=/community');
  }

  if (!user) {
    return (
      <Card>
        <CardContent className="p-4">
          <Button variant="outline" className="w-full justify-start text-muted-foreground" onClick={handleLoginClick}>
            <Edit className="mr-2 h-4 w-4" />
            What kind of podcast are you looking for?
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-4">
        <form onSubmit={handleCreatePost}>
          <div className="flex items-start gap-3">
            <Avatar className="h-10 w-10 border">
              <AvatarImage src={user.photoURL || undefined} />
              <AvatarFallback>{user.displayName?.charAt(0) || user.email?.charAt(0)}</AvatarFallback>
            </Avatar>
            <Textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => !topic && setIsFocused(false)}
              placeholder="What kind of podcast are you looking for? e.g., 'Looking for a good weekly tech news podcast...'"
              className="w-full border-0 shadow-none focus-visible:ring-0 px-0 resize-none"
              rows={isFocused || topic ? 3 : 1}
            />
          </div>
          {(isFocused || topic) && (
            <div className="flex justify-end mt-2">
              <Button type="submit" disabled={!topic.trim() || isPosting}>
                  {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Post
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
