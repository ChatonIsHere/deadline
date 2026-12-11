import { Help } from '@/components/common';
import { PinActions, PinGrid, PINS_HELP } from '@/components/nav-pins';
import { usePins } from '@/lib/pins';

/** 00 Navigation: the player's own grid of pins, anything from the command palette */
export function NavPage() {
    const pins = usePins();
    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <h1 className="font-display text-lg tracking-wider text-primary uppercase">Navigation</h1>
                <Help end>{PINS_HELP}</Help>
            </div>
            {pins.length ? <PinGrid /> : <p className="py-10 text-center text-sm text-muted-foreground">// nothing pinned. pin anything from Ctrl+K.</p>}
            <PinActions />
        </div>
    );
}
