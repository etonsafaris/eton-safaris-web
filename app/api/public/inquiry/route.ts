export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

import { NextResponse } from 'next/server';
import { formatDatabaseErrorMessage } from '@/lib/database-error-message';
import { submitWebsiteInquiry, type WebsiteInquiryInput } from '@/lib/submit-inquiry';

const SOURCES = new Set(['quote_request', 'contact', 'agent', 'website']);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WebsiteInquiryInput & { honeypot?: string };
    if (body.honeypot?.trim()) {
      return NextResponse.json({ ok: true, recorded: false, emailed: false });
    }

    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const message = String(body.message || '').trim();
    if (!name || !email.includes('@') || !message) {
      return NextResponse.json({ error: 'Name, email, and message are required.' }, { status: 400 });
    }

    const source = SOURCES.has(body.source) ? body.source : 'website';
    const result = await submitWebsiteInquiry({
      name,
      email,
      phone: String(body.phone || '').slice(0, 40),
      tour: String(body.tour || body.destination || '').slice(0, 240),
      destination: String(body.destination || '').slice(0, 240),
      guests: body.guests ?? null,
      travel_date: body.travel_date || null,
      message: message.slice(0, 8000),
      title: String(body.title || 'Website inquiry').slice(0, 240),
      source,
      agent_email: String(body.agent_email || '').slice(0, 240),
      notifyTitle: String(body.notifyTitle || 'New Inquiry').slice(0, 240),
    });

    if (result.error) {
      return NextResponse.json(
        { error: formatDatabaseErrorMessage(result.error.message) },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      recorded: result.recorded,
      emailed: result.emailed,
      id: result.id,
    });
  } catch (error) {
    console.error('[Public API] inquiry failed:', error);
    return NextResponse.json(
      { error: formatDatabaseErrorMessage(error) },
      { status: 500 }
    );
  }
}
