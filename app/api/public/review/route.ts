export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { formatDatabaseErrorMessage } from '@/lib/database-error-message';
import { deliverIncomingAlert } from '@/lib/deliver-alert';
import { createAdminClient } from '@/lib/supabase/admin';
import { saveWithColumnFallback } from '@/lib/supabase-save';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      author?: string;
      email?: string;
      title?: string;
      rating?: number | string;
      content?: string;
      country?: string;
      honeypot?: string;
    };
    if (body.honeypot?.trim()) {
      return NextResponse.json({ ok: true });
    }

    const author = body.author?.trim() || '';
    const content = body.content?.trim() || '';
    const email = body.email?.trim() || '';
    const country = body.country?.trim() || '';
    const rating = Number(body.rating) || 5;
    if (!author || !content) {
      return NextResponse.json({ error: 'Name and review text are required' }, { status: 400 });
    }
    if (!country) {
      return NextResponse.json({ error: 'Country of residence is required' }, { status: 400 });
    }

    const client = createAdminClient();
    const saved = await saveWithColumnFallback(
      'reviews',
      {
        author,
        email,
        title: body.title?.trim() || 'Website review',
        rating,
        source: 'Website',
        content,
        country,
      },
      { client }
    );
    if (saved.error) {
      return NextResponse.json({ error: formatDatabaseErrorMessage(saved.error.message) }, { status: 400 });
    }

    const title = 'New Tour Review';
    const message = `${author} (${email || 'no email'}) from ${country} rated ${body.title || 'a tour'} ${rating}/5: ${content}`;
    await deliverIncomingAlert({
      title,
      message,
      category: 'review',
      guestEmail: email,
      replyTo: email || undefined,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[Public API] review failed:', error);
    return NextResponse.json(
      { error: formatDatabaseErrorMessage(error) },
      { status: 500 }
    );
  }
}
