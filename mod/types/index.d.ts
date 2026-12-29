/** `replaying`: the sound comes from the recording, not from the app itself. */
export type PlayerStatus = 'idle' | 'done' | 'reading' | 'replaying' | 'paused'
/**
 * `more`: the app reads on unheard, so the loaded part grows. `waits`: the
 * microphone holds the rest up. `again`: loaded again from the start, unheard,
 * for what is missing, or all of it because the person asked for that. `failed`: it broke off. `whole`: loaded to the last word.
 * `held`: the app itself is paused in the middle of it. `none`: nothing more comes, or it is heard live.
 */
export type Load = 'none' | 'more' | 'waits' | 'again' | 'failed' | 'whole' | 'held'
/**
 * `at` and `total` in seconds: where the sound is, and how much of the reply is
 * loaded. `done`: heard whole, ready to replay. `isNewer`: a newer reply waits;
 * `isOther`: another one is in view; `isAway`: the reply is in a conversation that is not open.
 * `isFull`: the recording holds no more, though the app may read on.
 * `levels`: how loud a whole reply is along the way, two digits a place.
 * `report` counts the reports, so that two that look the same are told apart;
 * `when` is its time of day, for a player drawn later; `after` names the last
 * press it takes in of each player drawn: "id number", with commas between.
 */
export type Player = { status: PlayerStatus; at: number; total: number; load: Load; isNewer: boolean; isOther: boolean; isAway: boolean; isFull: boolean; speed: number; levels: string; report: number; when: number; after: string }

export type Size = 'large' | 'small' | 'minimum'
export type BarProps = { player: Player; size: Size; isWriting: boolean }

/** What a press on the player asks for; `speed` alone is the next one. */
export type Word = 'start' | 'again' | 'pause' | 'resume' | 'newest' | 'retry' | 'reload' | 'save' | 'speed' | 'goto'
export type Act = { n: number; word?: Word; to?: number; size?: Size; speed?: number; say?: string }
/** The acts not surely heard yet: a post may replace the one before it. */
export type Post = { id: string; acts: Act[] }

declare module 'claude-code' {
  interface PluginState {
    'read-aloud-control': { player: Player; isHidden: boolean; size: Size }
  }
}
