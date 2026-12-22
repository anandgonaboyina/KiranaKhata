import { NextResponse } from 'next/server';
import { getAdminConfigServer } from '@/lib/admin-config';

export async function GET() {
  try {
    const config = await getAdminConfigServer();
    return NextResponse.json({ supportPhone: config.adminPhone });
  } catch (err) {
    console.error('[public/support GET]', err);
    return NextResponse.json({ error: 'Unavailable' }, { status: 500 });
  }
}
