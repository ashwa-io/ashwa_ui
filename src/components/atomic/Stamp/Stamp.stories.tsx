import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';

import { Button } from '@/components/atomic/Button';
import type { Tone } from '@/lib/types';

import { Stamp } from './Stamp';

const TONES: Tone[] = ['neutral', 'brand', 'success', 'warning', 'danger', 'info'];

const meta = {
  title: 'Atomic/Stamp',
  component: Stamp,
  args: { label: 'Paid', caption: 'INV/26-27/0007', tone: 'success' },
} satisfies Meta<typeof Stamp>;

export default meta;

type Story = StoryObj<typeof meta>;

// Computed colours come back as oklch(L C H).
const oklch = (color: string) => {
  const [lightness, chroma, hue] = (/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)/.exec(color) ?? [])
    .slice(1)
    .map(Number);
  return { lightness, chroma, hue };
};

export const Default: Story = {
  play: async ({ canvas }) => {
    const stamp = canvas.getByRole('img', { name: 'Paid, INV/26-27/0007' });
    await expect(stamp).toBeVisible();
    // Paid has to read as green at a glance; the dark status-text green reads as black ink.
    const { chroma, hue } = oklch(getComputedStyle(stamp).color);
    await expect(hue).toBeGreaterThan(135);
    await expect(hue).toBeLessThan(165);
    await expect(chroma).toBeGreaterThan(0.15);
  },
};

export const LabelOnly: Story = {
  args: { label: 'Void', caption: undefined, tone: 'danger' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Void' })).toBeVisible();
  },
};

export const AllTones: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-10 p-6">
      {TONES.map(tone => (
        <Stamp key={tone} label={tone} caption="INV/26-27/0007" tone={tone} />
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const colors = TONES.map(
      tone => getComputedStyle(canvas.getByRole('img', { name: `${tone}, INV/26-27/0007` })).color
    );
    await expect(new Set(colors).size).toBe(TONES.length);
  },
};

export const AllTonesDark: Story = {
  ...AllTones,
  globals: { theme: 'dark' },
};

const Replay: React.FC<React.ComponentProps<typeof Stamp>> = props => {
  const [count, setCount] = useState(1);
  return (
    <div className="flex flex-col items-start gap-8 p-6">
      <Button onClick={() => setCount(count + 1)}>Stamp again</Button>
      <Stamp key={count} {...props} animate />
    </div>
  );
};

// The landing plays on mount; each click mounts a fresh impression.
export const Animated: Story = {
  render: args => <Replay {...args} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Stamp again' }));
    await expect(canvas.getByRole('img', { name: 'Paid, INV/26-27/0007' })).toBeVisible();
  },
};
