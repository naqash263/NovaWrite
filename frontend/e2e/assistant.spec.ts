import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures';
import { assistantKnowledge } from '../src/data/assistantKnowledge';
import { services } from '../src/data/services';

const page_ = '/services/ai-agents-chatbots';

test.describe('Website assistant', () => {
  test('the approved text is as new as the pages', () => {
    const saved = JSON.parse(readFileSync(new URL('../../backend/resources/assistant/knowledge.json', import.meta.url), 'utf8'));
    expect(saved, 'Run: npm run assistant:knowledge').toEqual(assistantKnowledge());
  });

  test('stays hidden when it cannot answer', async ({ page }) => {
    await page.goto(page_);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByTestId('try-assistant')).toHaveCount(0);
    // The recorded conversations are always there
    await expect(page.getByTestId('recorded-chat')).toHaveCount(2);
    await expect(page.getByTestId('recorded-chat').getByText('Passes to a person')).toHaveCount(2);
    const articles = services.find((s) => s.slug === 'ai-agents-chatbots')!.articles!;
    for (const a of articles) await expect(page.getByRole('link', { name: a.label })).toHaveAttribute('href', a.to);
  });

  test('answers, passes to a person, and keeps the question when it fails', async ({ page }) => {
    const asked: { question: string; state: string | null }[] = [];
    await page.route('**/api/assistant', async (route) => {
      if (route.request().method() === 'GET') return route.fulfill({ json: { available: true } });
      asked.push(route.request().postDataJSON());
      if (asked.length === 1) return route.fulfill({ json: { reply: 'نعم، بالعربية والإنجليزية.', status: 'answered', page: { path: '/services/ai-agents-chatbots', label: 'AI Agents & Chatbots' }, state: 'note-1', left: 7 } });
      if (asked.length === 2) return route.fulfill({ json: { reply: 'Naqash can tell you.', status: 'handover', page: { path: '/contact', label: 'Contact' }, state: 'note-2', left: 6 } });
      return route.fulfill({ status: 409, json: { reason: 'chat_full' } });
    });
    await page.goto(page_);
    const chat = page.getByTestId('try-assistant');
    await expect(chat).toContainText('You are talking to an AI');
    await expect(chat.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy-policy');

    await chat.getByRole('button', { name: /العربية/ }).click();
    const reply = chat.getByText('نعم، بالعربية والإنجليزية.');
    await expect(reply).toBeVisible();
    expect(await reply.evaluate((el) => getComputedStyle(el).direction)).toBe('rtl');

    const input = chat.getByLabel('Your question');
    await input.fill('Can I speak to a person?');
    await input.press('Enter');
    await expect(chat.getByText('Passes to a person')).toBeVisible();
    await expect(chat.getByRole('link', { name: /Ask Naqash/ })).toHaveAttribute('href', /wa\.me/);
    expect(asked.map((a) => a.state)).toEqual([null, 'note-1']);

    await input.fill('One more question');
    await chat.getByRole('button', { name: 'Ask', exact: true }).click();
    await expect(chat.getByRole('alert')).toContainText('This test chat is full');
    await expect(input).toHaveValue('One more question');

    await chat.getByRole('button', { name: 'Start a new chat' }).click();
    await expect(chat.getByText('Can I speak to a person?')).toHaveCount(0);
  });
});
