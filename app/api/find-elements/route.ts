import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer';

export const maxDuration = 60;

interface ClickableElement {
    selector: string;
    text: string;
    type: string;
    tag: string;
}

export async function POST(request: NextRequest) {
    try {
        const { url } = await request.json();

        if (!url) {
            return NextResponse.json(
                { error: 'URL is required' },
                { status: 400 }
            );
        }

        const browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        const page = await browser.newPage();

        // Navigate and wait for network to be idle
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

        // Extra wait for dynamic content (React/Next.js apps need time to render)
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Try to wait for common interactive elements to appear
        try {
            await page.waitForSelector('button, a, input[type="submit"], input[type="button"]', { timeout: 5000 });
        } catch (e) {
            // Continue even if no elements found yet
        }

        // Find all clickable elements
        const elements = await page.evaluate(() => {
            const clickables: ClickableElement[] = [];

            // Function to generate unique selector
            const getSelector = (el: Element): string => {
                // Try ID first
                if (el.id) return `#${el.id}`;

                // Try unique class combination
                if (el.className && typeof el.className === 'string') {
                    const classes = el.className.trim().split(/\s+/).filter(c => c);
                    if (classes.length > 0) {
                        const classSelector = '.' + classes.join('.');
                        const matches = document.querySelectorAll(classSelector);
                        if (matches.length === 1) return classSelector;
                    }
                }

                // Try data attributes
                const dataAttrs = Array.from(el.attributes)
                    .filter(attr => attr.name.startsWith('data-'))
                    .map(attr => `[${attr.name}="${attr.value}"]`)
                    .join('');
                if (dataAttrs) {
                    const dataSelector = el.tagName.toLowerCase() + dataAttrs;
                    const matches = document.querySelectorAll(dataSelector);
                    if (matches.length === 1) return dataSelector;
                }

                // Fallback: tag with nth-of-type
                const parent = el.parentElement;
                if (parent) {
                    const siblings = Array.from(parent.children).filter(
                        child => child.tagName === el.tagName
                    );
                    const index = siblings.indexOf(el) + 1;
                    if (siblings.length > 1) {
                        return `${el.tagName.toLowerCase()}:nth-of-type(${index})`;
                    }
                }

                return el.tagName.toLowerCase();
            };

            // Get text content, trimmed
            const getText = (el: Element): string => {
                const text = el.textContent?.trim() || '';
                return text.length > 50 ? text.substring(0, 47) + '...' : text;
            };

            // Find buttons
            document.querySelectorAll('button').forEach(btn => {
                clickables.push({
                    selector: getSelector(btn),
                    text: getText(btn),
                    type: 'button',
                    tag: 'button'
                });
            });

            // Find links
            document.querySelectorAll('a').forEach(link => {
                if (link.textContent?.trim()) {
                    clickables.push({
                        selector: getSelector(link),
                        text: getText(link),
                        type: 'link',
                        tag: 'a'
                    });
                }
            });

            // Find inputs with type submit/button
            document.querySelectorAll('input[type="submit"], input[type="button"]').forEach(input => {
                clickables.push({
                    selector: getSelector(input),
                    text: (input as HTMLInputElement).value || 'Submit',
                    type: 'input',
                    tag: 'input'
                });
            });

            // Find elements with onclick
            document.querySelectorAll('[onclick]').forEach(el => {
                if (!['button', 'a', 'input'].includes(el.tagName.toLowerCase())) {
                    clickables.push({
                        selector: getSelector(el),
                        text: getText(el) || '[Element with onclick]',
                        type: 'clickable',
                        tag: el.tagName.toLowerCase()
                    });
                }
            });

            return clickables;
        });

        await browser.close();

        return NextResponse.json({
            success: true,
            elements,
            count: elements.length
        });

    } catch (error) {
        return NextResponse.json(
            {
                error: error instanceof Error ? error.message : 'Unknown error'
            },
            { status: 500 }
        );
    }
}
