
'use client';

import { useState } from 'react';
import type { CommunityReply, PodcastEpisode, UserProfile } from '@/lib/types';
import { useFirestore, useCollection, useMemoFirebase, useUser, addDocumentNonBlocking, updateDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, query, orderBy, doc, serverTimestamp, increment } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Loader2, MessageSquare, Podcast, Send, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Image from 'next/image';
import { SearchPodcastDialog } from './search-podcast-dialog';

function ReplyCard({ reply }: { reply: CommunityReply }) {
  return (
    <div className="flex items-start gap-4">
      <Avatar className="h-9 w-9 border">
        <AvatarImage src={reply.author.avatarUrl} />
        <AvatarFallback>{reply.author.name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className="flex-1 space-y-2">
        <div>
          <span className="font-semibold text-sm">{reply.author.name}</span>
          <span className="text-xs text-muted-foreground ml-2">
            {reply.timestamp ? formatDistanceToNow(reply.timestamp.toDate(), { addSuffix: true }) : 'Just now'}
          </span>
        </div>
        <p className="text-sm">{reply.comment}</p>
        {reply.podcast && (
          <div className="flex items-center gap-3 p-2 rounded-md border bg-muted/50 max-w-sm">
            <Image src={reply.podcast.artworkUrl} alt={reply.podcast.podcastName} width={40} height={40} className="rounded" />
            <div>
              <p className="font-semibold text-xs line-clamp-1">{reply.podcast.episodeTitle}</p>
              <p className="text-xs text-muted-foreground">{reply.podcast.podcastName}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ReplySection({ postId }: { postId: string }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [comment, setComment] = useState('');
  const [attachedPodcast, setAttachedPodcast] = useState<PodcastEpisode | null>(null);

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const repliesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'communityPosts', postId, 'replies'), orderBy('timestamp', 'asc'));
  }, [firestore, postId]);

  const { data: replies, isLoading } = useCollection<CommunityReply>(repliesQuery);

  const handleAddReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore) {
      toast({ title: 'Please log in to reply.', variant: 'destructive' });
      return;
    }
    if (!comment.trim()) {
      toast({ title: 'Reply cannot be empty.', variant: 'destructive' });
      return;
    }

    const postRef = doc(firestore, 'communityPosts', postId);
    const repliesCollection = collection(firestore, 'communityPosts', postId, 'replies');

    const authorName = userProfile?.username || user.displayName || user.email || 'Anonymous';

    const newReply: Omit<CommunityReply, 'id'> = {
      authorId: user.uid,
      author: {
        name: authorName,
        avatarUrl: user.photoURL || '',
      },
      comment,
      timestamp: serverTimestamp(),
    };

    if (attachedPodcast) {
      newReply.podcast = attachedPodcast;
    }

    addDocumentNonBlocking(repliesCollection, newReply);
    updateDocumentNonBlocking(postRef, { replyCount: increment(1) });

    setComment('');
    setAttachedPodcast(null);
  };

  return (
    <div className="space-y-4 pt-4 border-t">
      <h4 className="text-sm font-semibold flex items-center gap-2">
        <MessageSquare className="h-4 w-4" />
        Replies ({replies?.length ?? 0})
      </h4>
      {isLoading && <Loader2 className="h-6 w-6 animate-spin mx-auto" />}
      
      {!isLoading && replies && replies.length > 0 && (
        <div className="space-y-6">
          {replies.map(reply => (
            <ReplyCard key={reply.id} reply={reply} />
          ))}
        </div>
      )}

      {user && (
        <form onSubmit={handleAddReply} className="flex items-start gap-3 pt-4">
          <Avatar className="h-9 w-9 border">
            <AvatarImage src={user.photoURL || undefined} />
            <AvatarFallback>{user.displayName?.charAt(0) || user.email?.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a reply..."
              rows={2}
            />
            {attachedPodcast && (
              <div className="relative flex items-center gap-3 p-2 rounded-md border bg-muted/50 max-w-sm">
                <Image src={attachedPodcast.artworkUrl} alt={attachedPodcast.podcastName} width={32} height={32} className="rounded" />
                <div>
                    <p className="font-semibold text-xs line-clamp-1">{attachedPodcast.episodeTitle}</p>
                    <p className="text-xs text-muted-foreground">{attachedPodcast.podcastName}</p>
                </div>
                 <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute top-1 right-1 h-6 w-6"
                    onClick={() => setAttachedPodcast(null)}
                >
                    <X className="h-4 w-4" />
                </Button>
              </div>
            )}
            <div className="flex justify-between items-center">
              <SearchPodcastDialog onSelectPodcast={setAttachedPodcast}>
                 <Button type="button" variant="ghost" size="sm">
                    <Podcast className="mr-2" />
                    Attach Podcast
                </Button>
              </SearchPodcastDialog>
              <Button type="submit" size="sm" disabled={!comment.trim()}>
                <Send className="mr-2" />
                Reply
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
