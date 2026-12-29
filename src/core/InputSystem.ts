import { Base } from "./Base";
import { Vector2 } from "./Vector2";

export type MouseButton = 0 | 1 | 2;

/**
 * Tracks keyboard, mouse, wheel, and pointer input for the application.
 */
export class InputSystem extends Base {
    private readonly pressedKeys = new Set<string>();
    private readonly downKeys = new Set<string>();
    private readonly releasedKeys = new Set<string>();
    private readonly pressedButtons = new Set<MouseButton>();
    private readonly downButtons = new Set<MouseButton>();
    private readonly releasedButtons = new Set<MouseButton>();
    private readonly activePointers = new Map<number, Vector2>();
    private coordinateElement: HTMLElement | undefined;
    private disposed = false;

    public readonly mousePosition = new Vector2(0, 0);
    public readonly mouseDelta = new Vector2(0, 0);
    public mouseWheel = 0;

    public constructor(coordinateElement?: HTMLElement) {
        super();
        this.coordinateElement = coordinateElement;

        document.addEventListener("keydown", this.onKeyDown);
        document.addEventListener("keyup", this.onKeyUp);
        document.addEventListener("pointerdown", this.onPointerDown);
        document.addEventListener("pointermove", this.onPointerMove);
        document.addEventListener("pointerup", this.onPointerUp);
        document.addEventListener("pointercancel", this.onPointerCancel);
        document.addEventListener("mousedown", this.onMouseDown);
        document.addEventListener("mousemove", this.onMouseMove);
        document.addEventListener("mouseup", this.onMouseUp);
        document.addEventListener("wheel", this.onWheel, { passive: false });
        window.addEventListener("blur", this.onBlur);
        document.addEventListener("contextmenu", this.onContextMenu);
    }

    public setCoordinateElement(element: HTMLElement): void {
        this.coordinateElement = element;
    }

    public isKeyDown(key: string): boolean {
        return this.downKeys.has(this.normalizeKey(key));
    }

    public isKeyPressed(key: string): boolean {
        return this.pressedKeys.has(this.normalizeKey(key));
    }

    public isKeyReleased(key: string): boolean {
        return this.releasedKeys.has(this.normalizeKey(key));
    }

    public getKey(key: string): boolean {
        return this.isKeyDown(key);
    }

    public getKeyDown(key: string): boolean {
        return this.isKeyPressed(key);
    }

    public getKeyUp(key: string): boolean {
        return this.isKeyReleased(key);
    }

    public getAxis(negativeKey: string, positiveKey: string): number {
        return (this.isKeyDown(positiveKey) ? 1 : 0)
            - (this.isKeyDown(negativeKey) ? 1 : 0);
    }

    public isMouseButtonDown(button: MouseButton = 0): boolean {
        return this.downButtons.has(button);
    }

    public isMouseButtonPressed(button: MouseButton = 0): boolean {
        return this.pressedButtons.has(button);
    }

    public isMouseButtonReleased(button: MouseButton = 0): boolean {
        return this.releasedButtons.has(button);
    }

    public getMouseButton(button: MouseButton = 0): boolean {
        return this.isMouseButtonDown(button);
    }

    public getMouseButtonDown(button: MouseButton = 0): boolean {
        return this.isMouseButtonPressed(button);
    }

    public getMouseButtonUp(button: MouseButton = 0): boolean {
        return this.isMouseButtonReleased(button);
    }

    public setPreventContextMenu(prevent: boolean): void {
        this.shouldPreventContextMenu = prevent;
    }

    public getPointerPosition(pointerId: number): Vector2 | undefined {
        return this.activePointers.get(pointerId)?.clone();
    }

    public getActivePointerCount(): number {
        return this.activePointers.size;
    }

    public endFrame(): void {
        this.pressedKeys.clear();
        this.releasedKeys.clear();
        this.pressedButtons.clear();
        this.releasedButtons.clear();
        this.mouseDelta.x = 0;
        this.mouseDelta.y = 0;
        this.mouseWheel = 0;
    }

    public dispose(): void {
        if (this.disposed) return;
        this.disposed = true;

        document.removeEventListener("keydown", this.onKeyDown);
        document.removeEventListener("keyup", this.onKeyUp);
        document.removeEventListener("pointerdown", this.onPointerDown);
        document.removeEventListener("pointermove", this.onPointerMove);
        document.removeEventListener("pointerup", this.onPointerUp);
        document.removeEventListener("pointercancel", this.onPointerCancel);
        document.removeEventListener("mousedown", this.onMouseDown);
        document.removeEventListener("mousemove", this.onMouseMove);
        document.removeEventListener("mouseup", this.onMouseUp);
        document.removeEventListener("wheel", this.onWheel);
        window.removeEventListener("blur", this.onBlur);
        document.removeEventListener("contextmenu", this.onContextMenu);

        this.downKeys.clear();
        this.pressedKeys.clear();
        this.releasedKeys.clear();
        this.downButtons.clear();
        this.pressedButtons.clear();
        this.releasedButtons.clear();
        this.activePointers.clear();
    }

    private normalizeKey(key: string): string {
        const trimmed = key.trim();
        if (/^Space$/i.test(trimmed)) return "space";
        if (/^Key[A-Z]$/i.test(trimmed)) return trimmed.slice(3).toLowerCase();
        if (/^Digit[0-9]$/.test(trimmed)) return trimmed.slice(5);
        const aliases: Record<string, string> = {
            " ": "space",
            esc: "escape",
            "arrowleft": "arrowleft",
            "arrowright": "arrowright",
            "arrowup": "arrowup",
            "arrowdown": "arrowdown",
            return: "enter"
        };
        const normalized = trimmed.toLowerCase();
        return aliases[normalized] ?? normalized;
    }

    private getEventKey(event: KeyboardEvent): string {
        if (/^Space$/i.test(event.code)) return "space";
        if (/^Key[A-Z]$/i.test(event.code)) return event.code.slice(3).toLowerCase();
        if (/^Digit[0-9]$/.test(event.code)) return event.code.slice(5);
        return this.normalizeKey(event.key);
    }

    private onKeyDown = (event: KeyboardEvent): void => {
        if (this.disposed) return;
        const key = this.getEventKey(event);
        if (!this.downKeys.has(key)) {
            this.downKeys.add(key);
            this.pressedKeys.add(key);
            this.fire("key_pressed", key, event);
        }
        if (this.shouldPreventKeyDefault(key)) event.preventDefault();
        this.fire("key_down", key, event);
    };

    private onKeyUp = (event: KeyboardEvent): void => {
        if (this.disposed) return;
        const key = this.getEventKey(event);
        if (this.downKeys.delete(key)) this.releasedKeys.add(key);
        this.fire("key_released", key, event);
    };

    private onPointerDown = (event: PointerEvent): void => {
        if (this.disposed) return;
        const position = this.toLocalPosition(event.clientX, event.clientY);
        this.activePointers.set(event.pointerId, position);
        this.updateMousePosition(position);
        if (event.button >= 0 && event.button <= 2) {
            this.setButtonDown(event.button as MouseButton);
        }
        this.fire("pointer_down", event.pointerId, position.clone(), event);
    };

    private onPointerMove = (event: PointerEvent): void => {
        if (this.disposed) return;
        const position = this.toLocalPosition(event.clientX, event.clientY);
        this.activePointers.set(event.pointerId, position);
        this.updateMousePosition(position);
        this.fire("pointer_move", event.pointerId, position.clone(), event);
    };

    private onPointerUp = (event: PointerEvent): void => {
        if (this.disposed) return;
        const position = this.toLocalPosition(event.clientX, event.clientY);
        this.activePointers.delete(event.pointerId);
        this.updateMousePosition(position);
        if (event.button >= 0 && event.button <= 2) {
            this.setButtonUp(event.button as MouseButton);
        }
        this.fire("pointer_up", event.pointerId, position.clone(), event);
    };

    private onPointerCancel = (event: PointerEvent): void => {
        if (this.disposed) return;
        this.activePointers.delete(event.pointerId);
        this.fire("pointer_cancel", event.pointerId, event);
    };

    private onMouseDown = (event: MouseEvent): void => {
        if (this.disposed || event.button < 0 || event.button > 2) return;
        this.setButtonDown(event.button as MouseButton);
        this.fire("mouse_down", event.button, event);
    };

    private onMouseMove = (event: MouseEvent): void => {
        if (this.disposed) return;
        this.updateMousePosition(this.toLocalPosition(event.clientX, event.clientY));
    };

    private onMouseUp = (event: MouseEvent): void => {
        if (this.disposed || event.button < 0 || event.button > 2) return;
        this.setButtonUp(event.button as MouseButton);
        this.fire("mouse_up", event.button, event);
    };

    private onWheel = (event: WheelEvent): void => {
        if (this.disposed) return;
        const multiplier = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
            : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? 400 : 1;
        this.mouseWheel += event.deltaY * multiplier;
        this.fire("mouse_wheel", this.mouseWheel, event);
    };

    private onBlur = (): void => {
        this.downKeys.clear();
        this.downButtons.clear();
        this.activePointers.clear();
    };

    private onContextMenu = (event: MouseEvent): void => {
        if (this.shouldPreventContextMenu) event.preventDefault();
    };

    private shouldPreventContextMenu = false;

    private shouldPreventKeyDefault(key: string): boolean {
        return key === "space" || key === "arrowup" || key === "arrowdown"
            || key === "arrowleft" || key === "arrowright";
    }

    private setButtonDown(button: MouseButton): void {
        if (!this.downButtons.has(button)) {
            this.downButtons.add(button);
            this.pressedButtons.add(button);
        }
    }

    private setButtonUp(button: MouseButton): void {
        if (this.downButtons.delete(button)) this.releasedButtons.add(button);
    }

    private updateMousePosition(position: Vector2): void {
        this.mouseDelta.x += position.x - this.mousePosition.x;
        this.mouseDelta.y += position.y - this.mousePosition.y;
        this.mousePosition.x = position.x;
        this.mousePosition.y = position.y;
    }

    private toLocalPosition(clientX: number, clientY: number): Vector2 {
        if (!this.coordinateElement) return new Vector2(clientX, clientY);
        const rect = this.coordinateElement.getBoundingClientRect();
        return new Vector2(clientX - rect.left, clientY - rect.top);
    }
}
