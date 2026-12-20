import * as React from 'npm:react@18.3.1';
import { Button, Text } from 'npm:@react-email/components@0.0.22';
import type { TemplateEntry } from './registry.ts';
import { Layout, text, button } from './layout.tsx';

interface Props { name?: string; phone?: string; email?: string; message?: string }
function ContactSupport({ name = 'Visitor', phone = '', email = '', message = '' }: Props) {
  return <Layout preview="A new support message has been saved" title="New contact message">
    <Text style={text}><strong>Name:</strong> {name}<br /><strong>Phone:</strong> {phone}<br /><strong>Email:</strong> {email}</Text>
    <Text style={{ ...text, whiteSpace: 'pre-wrap' }}>{message}</Text>
    <Text style={text}>Reply to this email to contact the visitor. A copy is saved in the admin Contact Messages tab.</Text>
    <Button href="https://tabedaar.com/admin" style={button}>Open admin dashboard</Button>
  </Layout>;
}
export const template = {
  component: ContactSupport,
  subject: 'New contact message — Tabedaar.com',
  displayName: 'Contact support message',
  to: 'contact@tabedaar.com',
  previewData: { name: 'Example visitor', phone: 'Visitor phone number', email: 'visitor@example.com', message: 'I would like help with shopping from Lahore.' },
} satisfies TemplateEntry;
