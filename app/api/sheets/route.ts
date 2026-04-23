import { NextResponse } from 'next/server';

const APPS_SCRIPT_URL = process.env.NEXT_PUBLIC_APPS_SCRIPT_URL;

export async function GET() {
  if (!APPS_SCRIPT_URL) {
    return NextResponse.json({ error: 'GAS URL not configured' }, { status: 500 });
  }

  try {
    const response = await fetch(`${APPS_SCRIPT_URL}?action=getRank`, {
      cache: 'no-store'
    });
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error fetching rankings:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!APPS_SCRIPT_URL) {
    return NextResponse.json({ error: 'GAS URL not configured' }, { status: 500 });
  }

  try {
    const body = await request.json();
    const response = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify({
        action: 'save',
        ...body
      }),
    });
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error saving record:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
