import type { ComponentType } from 'npm:react@18.3.1'

import { template as orderConfirmation } from './order-confirmation.tsx'
import { template as orderUpdate } from './order-update.tsx'
import { template as newOrderStaff } from './new-order-staff.tsx'
import { template as contactSupport } from './contact-support.tsx'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome.tsx'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'contact-support': contactSupport,
  'order-confirmation': orderConfirmation,
  'order-update': orderUpdate,
  'new-order-staff': newOrderStaff,
}
