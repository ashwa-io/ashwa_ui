import { useRef, useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { Avatar } from '@/components/atomic/Avatar';
import { Button } from '@/components/atomic/Button';
import { Text } from '@/components/atomic/Text';

import { Autocomplete } from './Autocomplete';
import type { AutocompleteProps } from './Autocomplete';

interface Child {
  id: string;
  name: string;
  grade: string;
  roll: number;
}

const CHILDREN: Child[] = [
  { id: 'c1', name: 'Aarav Sharma', grade: 'Class 4B', roll: 12 },
  { id: 'c2', name: 'Ananya Gupta', grade: 'Class 2A', roll: 3 },
  { id: 'c3', name: 'Arjun Reddy', grade: 'Class 5C', roll: 21 },
  { id: 'c4', name: 'Diya Patel', grade: 'Class 1A', roll: 8 },
  { id: 'c5', name: 'Ishaan Verma', grade: 'Class 3B', roll: 15 },
  { id: 'c6', name: 'Kabir Singh', grade: 'Class 4A', roll: 2 },
  { id: 'c7', name: 'Meera Nair', grade: 'Class 2B', roll: 19 },
  { id: 'c8', name: 'Saanvi Joshi', grade: 'Class 5A', roll: 7 },
];

// Stands in for the server: the component itself never filters. Empty text asks for nothing.
const searchChildren = (all: Child[], text: string): Child[] => {
  const query = text.trim().toLowerCase();
  return query === '' ? [] : all.filter(child => child.name.toLowerCase().includes(query));
};

interface DemoProps extends AutocompleteProps<Child> {
  /** Fake network time; 0 answers at once. */
  delay?: number;
  /** false: show `items` as they are, whatever is typed. */
  search?: boolean;
  /** What the app does with a pick, e.g. clear the box after adding the child somewhere. */
  textAfterPick?: string;
}

// The app's side: it owns the text, marks the search pending at once, then "fetches".
const Demo: React.FC<DemoProps> = props => {
  const { delay = 0, search = true, textAfterPick, ...args } = props;
  const [text, setText] = useState(args.inputValue);
  const [results, setResults] = useState(() => searchChildren(args.items, args.inputValue));
  const [loading, setLoading] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const change = (next: string) => {
    setText(next);
    args.onInputValueChange(next);
    window.clearTimeout(timer.current);
    if (delay === 0) {
      setResults(searchChildren(args.items, next));
      return;
    }
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setResults(searchChildren(args.items, next));
      setLoading(false);
    }, delay);
  };

  return (
    <Autocomplete
      {...args}
      items={search ? results : args.items}
      loading={loading || args.loading}
      inputValue={text}
      onInputValueChange={change}
      onSelect={child => {
        args.onSelect(child);
        if (textAfterPick !== undefined) setText(textAfterPick);
      }}
    />
  );
};

const ChildRow: React.FC<{ child: Child }> = props => (
  <>
    <Avatar name={props.child.name} size="sm" shape="circle" />
    <div className="flex min-w-0 flex-col">
      <Text>{props.child.name}</Text>
      <Text size="xs" tone="muted">
        {props.child.grade} · Roll {props.child.roll}
      </Text>
    </div>
  </>
);

const meta = {
  title: 'Molecule/Autocomplete',
  component: Autocomplete<Child>,
  args: {
    label: 'Find a child',
    placeholder: 'Search by name',
    items: CHILDREN,
    getItemKey: child => child.id,
    getItemLabel: child => child.name,
    inputValue: '',
    onInputValueChange: fn(),
    onSelect: fn(),
  },
  render: args => <Demo {...args} />,
  decorators: [Story => <div className="w-72">{Story()}</div>],
} satisfies Meta<typeof Autocomplete<Child>>;

export default meta;

type Story = StoryObj<typeof meta>;

type Canvas = { getByRole: typeof screen.getByRole };
type KeyboardUser = { keyboard: (text: string) => Promise<void> };

const box = (canvas: Canvas) => canvas.getByRole('combobox', { name: 'Find a child' });

// Finish closed: an overlay left closing fails axe, and an open one can leak into the next story.
const close = async (userEvent: KeyboardUser) => {
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
};

export const Default: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'ar');
    // Aarav Sharma and Arjun Reddy.
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(2));
    await userEvent.click(screen.getByRole('option', { name: 'Arjun Reddy' }));
    await expect(args.onSelect).toHaveBeenCalledWith(CHILDREN[2]);
    await expect(args.onInputValueChange).toHaveBeenLastCalledWith('Arjun Reddy');
    await expect(box(canvas)).toHaveValue('Arjun Reddy');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  },
};

// Server search: the app marks it pending at once, so "No results" never flashes first.
export const Async: Story = {
  render: args => <Demo {...args} delay={300} />,
  play: async ({ args, canvas, canvasElement, userEvent }) => {
    const spinner = () => canvasElement.querySelector('[data-slot="spinner"]');
    await userEvent.type(box(canvas), 'meera');
    await expect(await screen.findByText('Searching…')).toBeInTheDocument();
    await expect(spinner()).toHaveAccessibleName('Searching…');
    await expect(screen.queryByText('No results')).toBeNull();
    await expect(await screen.findByRole('option', { name: 'Meera Nair' })).toBeVisible();
    await waitFor(() => expect(spinner()).toBeNull());
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelect).toHaveBeenCalledWith(CHILDREN[6]);
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  },
};

export const RichRows: Story = {
  args: { renderItem: child => <ChildRow child={child} /> },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'a');
    const row = await screen.findByRole('option', { name: /Kabir Singh/ });
    await expect(row).toHaveTextContent('Class 4A · Roll 2');
    await expect(row.querySelector('[data-slot="avatar"]')).not.toBeNull();
    await userEvent.click(row);
    await expect(args.onSelect).toHaveBeenCalledWith(CHILDREN[5]);
    await expect(box(canvas)).toHaveValue('Kabir Singh');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  },
};

export const Keyboard: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'an');
    const options = await screen.findAllByRole('option');
    // The first suggestion is ready for Enter straight after typing.
    await waitFor(() => expect(options[0]).toHaveAttribute('data-highlighted'));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(options[1]).toHaveAttribute('data-highlighted'));
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(options[0]).toHaveAttribute('data-highlighted'));
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(args.onSelect).toHaveBeenCalledWith(searchChildren(CHILDREN, 'an')[1]);
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  },
};

export const EscapeCloses: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'ar');
    await screen.findByRole('listbox');
    await close(userEvent);
    await expect(box(canvas)).toHaveValue('ar');
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};

// The typed text stays when focus leaves without a pick.
export const KeepsTextOnBlur: Story = {
  render: args => (
    <div className="flex flex-col gap-2">
      <Demo {...args} />
      <Button variant="outline">Next field</Button>
    </div>
  ),
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'ar');
    await screen.findByRole('listbox');
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Next field' })).toHaveFocus();
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    await expect(box(canvas)).toHaveValue('ar');
    await expect(args.onInputValueChange).toHaveBeenLastCalledWith('ar');
  },
};

// onSelect runs after the label is reported, so the app can put other text in the box.
export const PickCanClearText: Story = {
  render: args => <Demo {...args} textAfterPick="" />,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'diya');
    await userEvent.click(await screen.findByRole('option', { name: 'Diya Patel' }));
    await expect(args.onSelect).toHaveBeenCalledWith(CHILDREN[3]);
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
    await expect(box(canvas)).toHaveValue('');
  },
};

// Matching is the caller's job: items show as given, whatever is typed.
export const DoesNotFilter: Story = {
  args: { items: CHILDREN.slice(0, 3) },
  render: args => <Demo {...args} search={false} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'zzz');
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3));
    await close(userEvent);
  },
};

export const NoResults: Story = {
  args: { emptyText: 'No child by that name' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'zzz');
    await expect(await screen.findByText('No child by that name')).toBeVisible();
    await expect(screen.queryAllByRole('option')).toHaveLength(0);
    await close(userEvent);
  },
};

export const MinChars: Story = {
  args: { minChars: 3 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'ar');
    await expect(await screen.findByText('Type at least 3 characters')).toBeVisible();
    await expect(screen.queryAllByRole('option')).toHaveLength(0);
    await userEvent.type(box(canvas), 'j');
    await expect(await screen.findByRole('option', { name: 'Arjun Reddy' })).toBeVisible();
    await expect(screen.queryByText('Type at least 3 characters')).toBeNull();
    await close(userEvent);
  },
};

// With nothing typed there is nothing to show, so no empty popup covers the page.
export const NoPopupWhileEmpty: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(box(canvas));
    await userEvent.keyboard('{ArrowDown}');
    await expect(screen.queryByRole('listbox')).toBeNull();
    await userEvent.type(box(canvas), 'k');
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  },
};

export const Clear: Story = {
  args: { inputValue: 'Aarav' },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
    await expect(args.onInputValueChange).toHaveBeenLastCalledWith('');
    await expect(box(canvas)).toHaveValue('');
    await expect(box(canvas)).toHaveFocus();
    await expect(canvas.queryByRole('button', { name: 'Clear' })).toBeNull();
  },
};

export const Disabled: Story = {
  args: { inputValue: 'Aarav', disabled: true },
  play: async ({ canvas }) => {
    await expect(box(canvas)).toBeDisabled();
    await expect(canvas.queryByRole('button', { name: 'Clear' })).toBeNull();
  },
};

export const WithError: Story = {
  args: { description: 'Search by first or last name.', error: 'Pick a child to continue.' },
  play: async ({ canvas }) => {
    await expect(box(canvas)).toHaveAttribute('aria-invalid', 'true');
    await expect(box(canvas)).toHaveAccessibleDescription(
      'Search by first or last name. Pick a child to continue.'
    );
  },
};

// Same field heights as Select: md 32px, sm 28px.
export const Small: Story = {
  args: { size: 'sm' },
  play: async ({ canvas }) => {
    const group = box(canvas).closest('[data-slot="input-group"]')!;
    await expect(group.getBoundingClientRect().height).toBe(28);
  },
};

export const LooksLikeTheOtherPopups: Story = {
  play: async ({ canvas, userEvent }) => {
    const group = box(canvas).closest('[data-slot="input-group"]')!;
    await expect(group.getBoundingClientRect().height).toBe(32);
    await userEvent.type(box(canvas), 'a');
    const popup = (await screen.findByRole('listbox')).closest('[data-slot="combobox-content"]')!;
    // As wide as the whole field, icon and clear button included.
    await waitFor(() =>
      expect(popup.getBoundingClientRect().width).toBe(group.getBoundingClientRect().width)
    );
    await expect(getComputedStyle(popup).borderTopLeftRadius).toBe(
      getComputedStyle(group).borderTopLeftRadius
    );
    // The highlight is the neutral selection colour, never the brand.
    const row = screen.getAllByRole('option')[0];
    await waitFor(() => expect(row).toHaveAttribute('data-highlighted'));
    const probe = document.createElement('div');
    probe.className = 'bg-accent';
    document.body.appendChild(probe);
    await expect(getComputedStyle(row).backgroundColor).toBe(
      getComputedStyle(probe).backgroundColor
    );
    probe.remove();
    await close(userEvent);
  },
};

// Stays open so axe checks the popup in dark mode.
export const Dark: Story = {
  args: { renderItem: child => <ChildRow child={child} /> },
  globals: { theme: 'dark' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(box(canvas), 'a');
    await waitFor(() => expect(screen.getByRole('listbox')).toBeVisible());
  },
};
