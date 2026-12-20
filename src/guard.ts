// Input time is monotonic. Never infer a choice from the passage of time.
export const guardMs = 620
export class PressGuard {
  private last = -Infinity
  private held = false
  private changed = -Infinity
  private ready(now: number) {
    return now - this.last >= guardMs && now - this.changed >= guardMs
  }
  enter(now: number) {
    this.changed = now
  }
  release() {
    this.held = false
  }
  attempt(now: number, kind: 'key' | 'tap', repeat = false) {
    if (kind === 'key') {
      if (this.held || repeat) return false
      this.held = true
    }
    const allow = this.ready(now)
    this.last = now
    return allow
  }
}
