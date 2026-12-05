import { Stamp } from './Stamp';

// Compile-time contract, checked by `yarn typecheck`, never rendered or published.
export const StampTypeTest: React.FC = () => (
  <div>
    {/* @ts-expect-error className is not part of the public API */}
    <Stamp label="Paid" className="x" />
    {/* @ts-expect-error style is not part of the public API */}
    <Stamp label="Paid" style={{ color: 'red' }} />
    {/* @ts-expect-error tones use the shared vocabulary: 'danger', not 'error' */}
    <Stamp label="Void" tone="error" />
    {/* @ts-expect-error the label is the stamp */}
    <Stamp caption="INV/26-27/0007" />
    <Stamp label="Void" caption="INV/26-27/0007" tone="danger" animate />
  </div>
);
