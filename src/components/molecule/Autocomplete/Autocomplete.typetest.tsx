import { Autocomplete } from './Autocomplete';

interface Child {
  id: string;
  name: string;
}

const items: Child[] = [{ id: 'a', name: 'A' }];
const key = (child: Child) => child.id;
const name = (child: Child) => child.name;
const noop = (_value: string) => {};
const pick = (_child: Child) => {};

// Compile-time contract, checked by `yarn typecheck`, never rendered or published.
export const AutocompleteTypeTest: React.FC = () => (
  <div>
    <Autocomplete
      label="a"
      items={items}
      getItemKey={key}
      getItemLabel={name}
      inputValue=""
      onInputValueChange={noop}
      onSelect={pick}
      // @ts-expect-error className is not part of the public API
      className="x"
    />
    <Autocomplete
      label="a"
      items={items}
      getItemKey={key}
      getItemLabel={name}
      inputValue=""
      onInputValueChange={noop}
      onSelect={pick}
      // @ts-expect-error style is not part of the public API
      style={{}}
    />
    {/* @ts-expect-error label is required: it is the accessible name */}
    <Autocomplete
      items={items}
      getItemKey={key}
      getItemLabel={name}
      inputValue=""
      onInputValueChange={noop}
      onSelect={pick}
    />
    <Autocomplete
      label="a"
      items={items}
      getItemKey={key}
      getItemLabel={name}
      inputValue=""
      onInputValueChange={noop}
      // @ts-expect-error onSelect receives the item, typed by items
      onSelect={(_value: string) => {}}
    />
    <Autocomplete
      label="a"
      items={items}
      getItemKey={key}
      getItemLabel={name}
      inputValue=""
      onInputValueChange={noop}
      onSelect={pick}
      // @ts-expect-error sizes are sm and md, as on the other inputs
      size="lg"
    />
    <Autocomplete
      label="a"
      hideLabel
      items={items}
      getItemKey={key}
      getItemLabel={name}
      renderItem={child => child.name}
      inputValue="b"
      onInputValueChange={noop}
      onSelect={child => child.id}
      loading
      minChars={2}
      emptyText="c"
      size="sm"
      disabled
    />
  </div>
);
