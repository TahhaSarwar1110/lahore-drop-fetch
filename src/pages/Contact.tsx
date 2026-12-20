import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { sendContactSubmission } from "@/lib/contactSubmission";
import { BUSINESS_PHONE_DISPLAY, BUSINESS_WHATSAPP_NUMBER, buildWhatsAppUrl } from "@/utils/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AIBotButton } from "@/components/AIBotButton";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z.string().trim().min(10, "Phone must be at least 10 digits").max(20).regex(/^[+\d\s()-]+$/, "Please enter a valid phone number"),
  email: z.string().trim().email("Invalid email address").max(255),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(1000),
});

const Contact = () => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const { toast } = useToast();

  const pendingRequest = useRef<{ id: string; fingerprint: string } | null>(null);
  const submission = useMutation({
    mutationFn: sendContactSubmission,
    onSuccess: ({ emailSent }) => {
      toast({
        title: "Message Received",
        description: emailSent
          ? "Your message has been saved for our support team."
          : "Your message is saved for our support team, but the email alert could not be sent. For urgent help, contact us on WhatsApp.",
      });
      setName(""); setPhone(""); setEmail(""); setMessage("");
      pendingRequest.current = null;
    },
    onError: () => toast({
      title: "Message Not Confirmed",
      description: "Your text is still here. Please try again or contact us on WhatsApp.",
      variant: "destructive",
    }),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submission.isPending) return;
    try {
      const values = contactSchema.parse({ name, phone, email, message });
      const fingerprint = JSON.stringify(values);
      if (pendingRequest.current?.fingerprint !== fingerprint) {
        pendingRequest.current = { id: crypto.randomUUID(), fingerprint };
      }
      submission.mutate({ name: values.name, phone: values.phone, email: values.email, message: values.message, id: pendingRequest.current.id });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({ title: "Validation Error", description: error.errors[0].message, variant: "destructive" });
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-2xl">
          <Card>
            <CardHeader>
              <h1 className="text-3xl font-semibold leading-none tracking-tight">Contact Tabedaar Support</h1>
              <CardDescription>
                Have questions? Send a message to our support team, or contact us directly on WhatsApp.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-6 space-y-2 text-sm">
                <a className="block text-primary underline" href={buildWhatsAppUrl(BUSINESS_WHATSAPP_NUMBER)} target="_blank" rel="noopener noreferrer">Chat on WhatsApp — {BUSINESS_PHONE_DISPLAY}</a>
                <a className="block text-primary underline" href="mailto:contact@tabedaar.com">Email contact@tabedaar.com</a>
              </div>
              <form onSubmit={handleSubmit} className="space-y-6">
                <fieldset disabled={submission.isPending} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Your phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    placeholder="Tell us how we can help you..."
                    rows={6}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  />
                </div>

                <Button type="submit" className="w-full" loading={submission.isPending}>
                  {submission.isPending ? "Sending Message…" : "Send Message"}
                </Button>
                </fieldset>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
      <AIBotButton />
    </div>
  );
};

export default Contact;
