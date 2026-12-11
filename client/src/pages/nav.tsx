import { Help } from '@/components/common';
import { PinBoard, PINS_HELP } from '@/components/nav-pins';

/** 00 Navigation: the player's own grid of pins, anything from the command palette */
export function NavPage() {
    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <h1 className="font-display text-lg tracking-wider text-primary uppercase">Navigation</h1>
                <Help end>{PINS_HELP}</Help>
            </div>
            <PinBoard />
        </div>
    );
}
