import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer';

export const maxDuration = 300; // 5 minutes max

interface SimulationRequest {
  targetUrl: string;
  clickSelector?: string;
  sources: Array<{
    name: string;
    utmSource: string;
    utmMedium: string;
    visits: number;
  }>;
}

interface LogEntry {
  timestamp: string;
  source: string;
  url: string;
  status: 'success' | 'error';
  message: string;
}

export async function POST(request: NextRequest) {
  const logs: LogEntry[] = [];

  try {
    const body: SimulationRequest = await request.json();
    const { targetUrl, clickSelector, sources } = body;

    // Validate input
    if (!targetUrl || !sources || sources.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    for (const source of sources) {
      for (let i = 0; i < source.visits; i++) {
        const timestamp = new Date().toISOString();

        try {
          const page = await browser.newPage();

          // Set referer header based on source to simulate real social media traffic
          const refererMap: Record<string, string> = {
            'facebook': 'https://www.facebook.com/',
            'instagram': 'https://www.instagram.com/',
            'twitter': 'https://twitter.com/',
            'linkedin': 'https://www.linkedin.com/',
            'tiktok': 'https://www.tiktok.com/',
            'pinterest': 'https://www.pinterest.com/',
            'youtube': 'https://www.youtube.com/',
            'telegram': 'https://t.me/',
            'threads': 'https://www.threads.net/',
            'google': 'https://www.google.com/',
            'whatsapp': 'https://chat.whatsapp.com/'
          };

          const referer = refererMap[source.utmSource] || 'https://www.google.com/';

          // Set extra headers including referer
          await page.setExtraHTTPHeaders({
            'Referer': referer,
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1'
          });

          await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 30000 });

          let finalRedirectUrl: string | null = null;

          // Click if selector provided
          if (clickSelector) {
            await page.waitForSelector(clickSelector, { timeout: 5000 });

            // Enable request interception to capture redirect URL
            await page.setRequestInterception(true);

            page.on('request', (interceptedRequest) => {
              const url = interceptedRequest.url();

              // Check if this is a navigation request to a different domain
              if (interceptedRequest.isNavigationRequest() && !url.includes('linkafood.com')) {
                // Store the redirect URL and add UTM parameters
                const urlObj = new URL(url);
                urlObj.searchParams.set('utm_source', source.utmSource);
                urlObj.searchParams.set('utm_medium', source.utmMedium);
                urlObj.searchParams.set('utm_campaign', 'simulator_test');
                finalRedirectUrl = urlObj.toString();
              }

              // Continue with the request
              interceptedRequest.continue();
            });

            try {
              // Click and wait for potential navigation
              await Promise.all([
                page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 }).catch(() => { }),
                page.click(clickSelector)
              ]);

              // If we captured a redirect URL with UTM params, navigate to it
              if (finalRedirectUrl) {
                await page.goto(finalRedirectUrl, { waitUntil: 'networkidle2', timeout: 30000 });
              }
            } catch (clickError) {
              // If click fails, log it but don't crash
              console.error('Click error:', clickError);
            }

            await new Promise(resolve => setTimeout(resolve, 2000));
          }

          logs.push({
            timestamp,
            source: source.name,
            url: finalRedirectUrl || targetUrl,
            status: 'success',
            message: `Visit ${i + 1}/${source.visits} from ${referer}${clickSelector ? ' with click and redirect' : ''}`
          });

          await page.close();

          // Small delay between visits
          await new Promise(resolve => setTimeout(resolve, 500));

        } catch (error) {
          logs.push({
            timestamp,
            source: source.name,
            url: targetUrl,
            status: 'error',
            message: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }
    }

    await browser.close();

    return NextResponse.json({
      success: true,
      logs,
      summary: {
        totalVisits: logs.filter(l => l.status === 'success').length,
        totalErrors: logs.filter(l => l.status === 'error').length,
        sources: sources.map(s => s.name)
      }
    });

  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Unknown error',
        logs
      },
      { status: 500 }
    );
  }
}
