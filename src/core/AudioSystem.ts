import { Sound } from "./Sound";
import type { SoundOptions } from "./Sound";

/**
 * Creates and controls sounds with shared master volume and mute settings.
 */
export class AudioSystem {
    private readonly sounds = new Set<Sound>();
    private masterVolume = 1;
    private muted = false;

    public createSound(src: string, options: SoundOptions = {}): Sound {
        return new Sound(src, options, this);
    }

    public setMasterVolume(volume: number): void {
        this.validateVolume(volume, "Master volume");
        this.masterVolume = volume;
        this.refreshSounds();
    }

    public setMuted(muted: boolean): void {
        this.muted = muted;
        this.refreshSounds();
    }

    public pauseAll(): void {
        for (const sound of this.sounds) sound.pause();
    }

    public stopAll(): void {
        for (const sound of this.sounds) sound.stop();
    }

    public dispose(): void {
        for (const sound of this.sounds) sound.dispose();
    }

    public _registerSound(sound: Sound): void {
        this.sounds.add(sound);
    }

    public _unregisterSound(sound: Sound): void {
        this.sounds.delete(sound);
    }

    public _getOutputVolume(soundVolume: number): number {
        return this.muted ? 0 : soundVolume * this.masterVolume;
    }

    private refreshSounds(): void {
        for (const sound of this.sounds) sound._refreshOutputVolume();
    }

    private validateVolume(volume: number, label: string): void {
        if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
            throw new RangeError(`${label} must be between 0 and 1.`);
        }
    }
}
