
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { chat } from '@/ai/flows/chatbot-flow';
import { Loader2, Send, Sparkles, User, Bot } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';

interface Message {
    role: 'user' | 'model';
    content: string;
}

export default function AiSandboxPage() {
    const { toast } = useToast();
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'model',
            content: "Hello! How can I help you today? You can ask me to find a podcast or generate discussion questions for one you've already chosen.",
        }
    ]);
    const [prompt, setPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);


    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!prompt || isGenerating) return;

        const newUserMessage: Message = { role: 'user', content: prompt };
        setMessages(prev => [...prev, newUserMessage]);
        setPrompt('');
        setIsGenerating(true);

        try {
            const history = messages.map(m => ({ role: m.role, content: m.content }));
            const response = await chat({ history, prompt });

            const newModelMessage: Message = { role: 'model', content: response };
            setMessages(prev => [...prev, newModelMessage]);

        } catch (error) {
            console.error('Failed to get chat response:', error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Could not get a response from the AI.',
            });
             const errorModelMessage: Message = { role: 'model', content: 'Sorry, I ran into an error. Please try again.' };
            setMessages(prev => [...prev, errorModelMessage]);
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
                    <div className="w-full max-w-3xl h-[calc(100vh-10rem)] flex flex-col">
                        <div className="text-center mb-6">
                            <div className="mx-auto bg-primary text-primary-foreground rounded-full p-3 w-fit mb-4">
                                <Sparkles className="w-10 h-10" />
                            </div>
                            <h1 className="font-headline text-4xl font-bold">AI Sandbox</h1>
                            <p className="text-muted-foreground text-lg mt-2">Your AI-powered podcast club assistant.</p>
                        </div>
                        
                        <Card className="flex-1 flex flex-col">
                            <CardContent className="flex-1 flex flex-col p-0">
                                <ScrollArea className="flex-1 p-6">
                                    <div className="space-y-6">
                                        {messages.map((message, index) => (
                                            <div key={index} className={`flex items-start gap-4 ${message.role === 'user' ? 'justify-end' : ''}`}>
                                                {message.role === 'model' && (
                                                    <Avatar className="w-8 h-8 border">
                                                        <AvatarFallback><Bot className="w-5 h-5" /></AvatarFallback>
                                                    </Avatar>
                                                )}
                                                <div className={`max-w-md rounded-xl px-4 py-3 shadow-sm ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                                    <ReactMarkdown className="prose prose-sm max-w-none text-current">
                                                      {message.content}
                                                    </ReactMarkdown>
                                                </div>
                                                {message.role === 'user' && (
                                                    <Avatar className="w-8 h-8 border">
                                                         <AvatarFallback><User className="w-5 h-5" /></AvatarFallback>
                                                    </Avatar>
                                                )}
                                            </div>
                                        ))}
                                        {isGenerating && (
                                            <div className="flex items-start gap-4">
                                                 <Avatar className="w-8 h-8 border">
                                                    <AvatarFallback><Bot className="w-5 h-5" /></AvatarFallback>
                                                </Avatar>
                                                 <div className="max-w-md rounded-xl px-4 py-3 shadow-sm bg-muted flex items-center gap-2">
                                                    <Loader2 className="w-5 h-5 animate-spin" />
                                                    <span className="text-sm text-muted-foreground">Thinking...</span>
                                                 </div>
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                                <div className="p-4 border-t">
                                    <form onSubmit={handleSendMessage} className="flex gap-2">
                                        <Input
                                            value={prompt}
                                            onChange={(e) => setPrompt(e.target.value)}
                                            placeholder="Ask something like 'Find podcasts about space'..."
                                            disabled={isGenerating}
                                        />
                                        <Button type="submit" disabled={isGenerating || !prompt}>
                                            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                            <span className="sr-only">Send</span>
                                        </Button>
                                    </form>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
