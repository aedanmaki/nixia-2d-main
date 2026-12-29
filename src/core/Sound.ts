import { Base } from "./Base";
import type { AudioSystem } from "./AudioSystem";

export interface SoundOptions {
    loop?: boolean;
    volume?: number;
    preload?: "none" | "metadata" | "auto";
}

/**
 * A playable audio resource managed by an AudioSystem or used on its own.
 */
export class Sound extends Base {
    private readonly audioElement: HTMLAudioElement;
    private readonly audioSystem?: AudioSystem;
    private disposed = false;
    private soundVolume: number;

    constructor(src: string, options: SoundOptions = {}, audioSystem?: AudioSystem) {
        super();

        if (!src.trim()) throw new Error("A sound source is required.");
        this.soundVolume = options.volume ?? 1;
        this.validateVolume(this.soundVolume);
        this.audioSystem = audioSystem;
        this.audioElement = new Audio(src);
        this.audioElement.loop = options.loop ?? false;
        this.audioElement.preload = options.preload ?? "auto";
        this.audioSystem?._registerSound(this);
        this._refreshOutputVolume();
    }

    public get isPlaying(): boolean {
        return !this.disposed && !this.audioElement.paused && !this.audioElement.ended;
    }

    public get volume(): number {
        return this.soundVolume;
    }

    public get currentTime(): number {
        return this.audioElement.currentTime;
    }

    public set currentTime(time: number) {
        if (!Number.isFinite(time) || time < 0) {
            throw new RangeError("Sound position must be a non-negative finite number.");
        }
        this.ensureNotDisposed();
        this.audioElement.currentTime = time;
    }

    public play(): Promise<void> {
        this.ensureNotDisposed();
        return this.audioElement.play();
    }

    public pause(): void {
        if (!this.disposed) this.audioElement.pause();
    }

    public stop(): void {
        if (this.disposed) return;
        this.audioElement.pause();
        this.audioElement.currentTime = 0;
    }

    public setVolume(volume: number): void {
        this.validateVolume(volume);
        this.ensureNotDisposed();
        this.soundVolume = volume;
        this._refreshOutputVolume();
    }

    public setLoop(loop: boolean): void {
        this.ensureNotDisposed();
        this.audioElement.loop = loop;
    }

    public dispose(): void {
        if (this.disposed) return;
        this.disposed = true;
        this.audioElement.pause();
        this.audioElement.removeAttribute("src");
        this.audioElement.load();
        this.audioSystem?._unregisterSound(this);
    }

    public _refreshOutputVolume(): void {
        if (this.disposed) return;
        const outputVolume = this.audioSystem?._getOutputVolume(this.soundVolume) ?? this.soundVolume;
        this.audioElement.volume = outputVolume;
    }

    private validateVolume(volume: number): void {
        if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
            throw new RangeError("Sound volume must be between 0 and 1.");
        }
    }

    private ensureNotDisposed(): void {
        if (this.disposed) throw new Error("Cannot use a disposed sound.");
    }
}
